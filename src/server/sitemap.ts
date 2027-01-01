import { and, asc, eq, sql } from 'drizzle-orm';
import { getDb } from '../lib/db';
import {
  ES_DIRECTORY_PATH,
  ES_HOME_PATH,
  esCityPath,
  esStatePath,
  getEsCity,
  getEsStates,
} from '../lib/es';
import { getAllEsGuides } from '../lib/es-guides';
import { getAllGuides } from '../lib/guides';
import { cities, operators, operatorServiceAreas } from '../lib/schema';
import { getAllServiceSpecs } from '../lib/services';
import { getZipOnlyOperators } from '../lib/search';
import { siteUrl } from '../lib/site';
import { getAllSizeSpecs } from '../lib/sizes';
import {
  absoluteUrl,
  cityPageLastmod,
  maxLastmod,
  type SitemapEntry,
} from '../lib/sitemap';

const publishedOperator = and(
  eq(operators.isPublished, true),
  eq(operators.isDemo, false),
  eq(operators.isBroker, false),
);

const listedOnCityPages = and(publishedOperator, eq(operators.verificationStatus, 'verified'));

/**
 * Build the canonical list of indexable sitemap entries across static hubs, size/service specs,
 * verified city/state pages, verified published operators, and markdown guides.
 * Shared by `/sitemap.xml` and server-side IndexNow submissions so both stay strictly in sync.
 */
export async function getSitemapEntries(base = siteUrl()): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [];

  const home: SitemapEntry = {
    loc: absoluteUrl(base, '/'),
    changefreq: 'daily',
    priority: 1.0,
  };
  const directoryHub: SitemapEntry = {
    loc: absoluteUrl(base, '/dumpster-rental'),
    changefreq: 'weekly',
    priority: 0.9,
  };
  const guidesHub: SitemapEntry = {
    loc: absoluteUrl(base, '/guides'),
    changefreq: 'weekly',
    priority: 0.8,
  };
  const sizesHub: SitemapEntry = {
    loc: absoluteUrl(base, '/sizes'),
    lastmod: '2026-12-14',
    changefreq: 'monthly',
    priority: 0.8,
  };
  const servicesHub: SitemapEntry = {
    loc: absoluteUrl(base, '/services'),
    lastmod: '2027-01-01',
    changefreq: 'monthly',
    priority: 0.8,
  };
  const calculatorsHub: SitemapEntry = {
    loc: absoluteUrl(base, '/calculators'),
    lastmod: '2027-01-01',
    changefreq: 'monthly',
    priority: 0.8,
  };
  entries.push(
    home,
    directoryHub,
    sizesHub,
    servicesHub,
    calculatorsHub,
    {
      loc: absoluteUrl(base, '/calculators/cubic-yard-calculator'),
      lastmod: '2027-01-01',
      changefreq: 'monthly',
      priority: 0.8,
    },
    {
      loc: absoluteUrl(base, '/calculators/dumpster-weight-calculator'),
      lastmod: '2027-01-01',
      changefreq: 'monthly',
      priority: 0.8,
    },
    guidesHub,
    { loc: absoluteUrl(base, '/about'), lastmod: '2026-12-18', changefreq: 'monthly', priority: 0.5 },
    { loc: absoluteUrl(base, '/disclosure'), changefreq: 'yearly', priority: 0.3 },
    { loc: absoluteUrl(base, '/privacy'), changefreq: 'yearly', priority: 0.3 },
    { loc: absoluteUrl(base, '/terms'), changefreq: 'yearly', priority: 0.3 },
  );

  for (const s of getAllSizeSpecs()) {
    entries.push({
      loc: absoluteUrl(base, `/sizes/${s.slug}`),
      lastmod: '2026-12-14',
      changefreq: 'monthly',
      priority: 0.8,
    });
  }

  for (const svc of getAllServiceSpecs()) {
    entries.push({
      loc: absoluteUrl(base, `/services/${svc.slug}`),
      lastmod: svc.slug === 'small-dumpster-rental' ? '2027-01-01' : '2026-12-14',
      changefreq: 'monthly',
      priority: 0.8,
    });
  }

  const cityLastmods: Array<string | Date | null | undefined> = [];
  const operatorLastmods: Array<string | Date | null | undefined> = [];
  const guideLastmods: Array<string | Date | null | undefined> = [];
  const esStateLastmods = new Map<string, Array<string | null>>();

  try {
    const db = getDb();
    const cityRows = await db
      .select({
        slug: cities.slug,
        stateSlug: cities.stateSlug,
        updatedAt: cities.updatedAt,
        listingLastmod: sql<string>`max(coalesce(${operators.lastVerifiedAt}, ${operators.updatedAt}))`,
      })
      .from(cities)
      .innerJoin(operatorServiceAreas, eq(operatorServiceAreas.cityId, cities.id))
      .innerJoin(operators, eq(operators.id, operatorServiceAreas.operatorId))
      .where(listedOnCityPages)
      .groupBy(cities.id, cities.slug, cities.stateSlug, cities.updatedAt)
      .orderBy(asc(cities.stateSlug), asc(cities.slug));

    const stateLastmods = new Map<string, Array<string | null>>();
    for (const c of cityRows) {
      const list = stateLastmods.get(c.stateSlug) ?? [];
      list.push(cityPageLastmod(c.updatedAt, [c.listingLastmod]));
      stateLastmods.set(c.stateSlug, list);
    }
    for (const op of await getZipOnlyOperators(db)) {
      const stateSlug = op.hqState!.toLowerCase();
      const list = stateLastmods.get(stateSlug) ?? [];
      list.push(maxLastmod(op.lastVerifiedAt ?? op.updatedAt));
      stateLastmods.set(stateSlug, list);
    }
    for (const [stateSlug, lastmods] of stateLastmods) {
      entries.push({
        loc: absoluteUrl(base, `/dumpster-rental/${stateSlug}`),
        lastmod: maxLastmod(...lastmods),
        changefreq: 'weekly',
        priority: 0.9,
      });
    }

    for (const c of cityRows) {
      const lastmod = cityPageLastmod(c.updatedAt, [c.listingLastmod]);
      cityLastmods.push(lastmod);
      entries.push({
        loc: absoluteUrl(base, `/dumpster-rental/${c.stateSlug}/${c.slug}`),
        lastmod,
        changefreq: 'weekly',
        priority: 0.9,
      });
      const esCity = getEsCity(c.stateSlug, c.slug);
      if (esCity) {
        const list = esStateLastmods.get(esCity.state) ?? [];
        list.push(lastmod);
        esStateLastmods.set(esCity.state, list);
        entries.push({
          loc: absoluteUrl(base, esCityPath(esCity)),
          lastmod,
          changefreq: 'weekly',
          priority: 0.8,
        });
      }
    }

    const ops = await db
      .select({
        slug: operators.slug,
        updatedAt: operators.updatedAt,
        lastVerifiedAt: operators.lastVerifiedAt,
      })
      .from(operators)
      .where(listedOnCityPages);

    for (const o of ops) {
      const lastmod = o.lastVerifiedAt ?? o.updatedAt;
      operatorLastmods.push(lastmod);
      entries.push({
        loc: absoluteUrl(base, `/operator/${o.slug}`),
        lastmod,
        changefreq: 'weekly',
        priority: 0.7,
      });
    }
  } catch {
    // DB may be unavailable in edge build cases; still emit static routes.
  }

  const guides = getAllGuides();
  for (const g of guides) {
    const entry: SitemapEntry = {
      loc: absoluteUrl(base, `/guides/${g.slug}`),
      lastmod: g.updated ?? null,
      changefreq: 'monthly',
      priority: 0.7,
    };
    if (g.updated) guideLastmods.push(g.updated);

    if (g.image) {
      const imageLoc = g.image.startsWith('http')
        ? g.image
        : absoluteUrl(base, g.image);
      entry.images = [
        {
          loc: imageLoc,
          title: g.title,
          caption: g.imageAlt ?? g.description,
        },
      ];
    }

    entries.push(entry);
  }

  const esGuides = getAllEsGuides();
  const esGuidesMax = maxLastmod(...esGuides.map((g) => g.updated));
  const esCitiesMax = maxLastmod(...[...esStateLastmods.values()].flat());
  entries.push({
    loc: absoluteUrl(base, ES_HOME_PATH),
    lastmod: maxLastmod(esGuidesMax, esCitiesMax),
    changefreq: 'weekly',
    priority: 0.8,
  });
  entries.push({
    loc: absoluteUrl(base, ES_DIRECTORY_PATH),
    lastmod: maxLastmod(esCitiesMax, esGuidesMax),
    changefreq: 'weekly',
    priority: 0.8,
  });
  for (const esState of getEsStates()) {
    entries.push({
      loc: absoluteUrl(base, esStatePath(esState.state)),
      lastmod: maxLastmod(...(esStateLastmods.get(esState.state) ?? []), esGuidesMax),
      changefreq: 'weekly',
      priority: 0.8,
    });
  }
  for (const g of esGuides) {
    entries.push({
      loc: absoluteUrl(base, `/es/${g.slug}`),
      lastmod: g.updated ?? null,
      changefreq: 'monthly',
      priority: 0.7,
    });
  }

  const guidesMax = maxLastmod(...guideLastmods);
  if (guidesMax) guidesHub.lastmod = guidesMax;

  const directoryMax = maxLastmod(...cityLastmods, ...operatorLastmods);
  if (directoryMax) directoryHub.lastmod = directoryMax;
  const homeMax = maxLastmod(directoryMax, guidesMax);
  if (homeMax) home.lastmod = homeMax;

  return entries;
}
