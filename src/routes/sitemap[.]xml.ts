import { createFileRoute } from '@tanstack/react-router';
import { and, asc, eq, sql } from 'drizzle-orm';
import { getDb } from '../lib/db';
import { getAllGuides } from '../lib/guides';
import { siteUrl } from '../lib/site';
import { cities, operators, operatorServiceAreas } from '../lib/schema';
import { getAllServiceSpecs } from '../lib/services';
import { getAllSizeSpecs } from '../lib/sizes';
import {
  absoluteUrl,
  cityPageLastmod,
  maxLastmod,
  renderUrlset,
  type SitemapEntry,
} from '../lib/sitemap';

const publishedOperator = and(
  eq(operators.isPublished, true),
  eq(operators.isDemo, false),
  eq(operators.isBroker, false),
);

const listedOnCityPages = and(publishedOperator, eq(operators.verificationStatus, 'verified'));

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const base = siteUrl();
        const entries: SitemapEntry[] = [];

        const home: SitemapEntry = {
          loc: absoluteUrl(base, '/'),
          changefreq: 'daily',
          priority: 1.0,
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
          lastmod: '2026-12-14',
          changefreq: 'monthly',
          priority: 0.8,
        };
        entries.push(
          home,
          sizesHub,
          servicesHub,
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
            lastmod: '2026-12-14',
            changefreq: 'monthly',
            priority: 0.8,
          });
        }

        const cityLastmods: Array<string | Date | null | undefined> = [];
        const operatorLastmods: Array<string | Date | null | undefined> = [];
        const guideLastmods: Array<string | Date | null | undefined> = [];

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
          }

          const ops = await db
            .select({
              slug: operators.slug,
              updatedAt: operators.updatedAt,
              lastVerifiedAt: operators.lastVerifiedAt,
            })
            .from(operators)
            .where(publishedOperator);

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

        const guidesMax = maxLastmod(...guideLastmods);
        if (guidesMax) guidesHub.lastmod = guidesMax;

        const directoryMax = maxLastmod(...cityLastmods, ...operatorLastmods);
        const homeMax = maxLastmod(directoryMax, guidesMax);
        if (homeMax) home.lastmod = homeMax;

        const body = renderUrlset(entries);

        return new Response(body, {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      },
    },
  },
});
