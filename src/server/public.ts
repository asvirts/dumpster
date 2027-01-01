import { createServerFn } from '@tanstack/react-start';
import { and, eq, inArray } from 'drizzle-orm';
import { env } from 'cloudflare:workers';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { getDb } from '../lib/db';
import { formatCurrency } from '../lib/geo';
import { leadEnv } from '../lib/leads/http';
import { cityHasLeadBuyers, operatorCanBuyLeads } from '../lib/leads/store';
import {
  events,
  operatorMaterials,
  operators,
  operatorSizes,
} from '../lib/schema';
import {
  getAreaPriceAverage,
  getCityWithOperators,
  getListedStates,
  getNearbyListedCities,
  getOperatorBySlug,
  getPriorityCities,
  getStateDirectory,
  getTopListedCities,
  searchOperators,
} from '../lib/search';
import { getServiceSpecBySlug } from '../lib/services';
import { getSizeSpecBySlug } from '../lib/sizes';
import { stateName } from '../lib/states';

export const getHomeData = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb();
  const [priorityCities, rawStates] = await Promise.all([
    getPriorityCities(db),
    getListedStates(db),
  ]);
  const states = rawStates
    .map((s) => ({
      abbr: s.state,
      slug: s.stateSlug,
      name: stateName(s.state),
      cityCount: Number(s.cityCount),
      operatorCount: Number(s.operatorCount),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { cities: priorityCities, states };
});

export const getDirectoryIndexData = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb();
  const [rawStates, topCities] = await Promise.all([
    getListedStates(db),
    getTopListedCities(db, 24),
  ]);
  const states = rawStates
    .map((s) => ({
      abbr: s.state,
      slug: s.stateSlug,
      name: stateName(s.state),
      cityCount: Number(s.cityCount),
      operatorCount: Number(s.operatorCount),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { states, topCities };
});

export const getSizePageData = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    const spec = getSizeSpecBySlug(data.slug);
    if (!spec) return null;
    const db = getDb();
    const matchYards = spec.nearbyYards
      ? [spec.yards, ...spec.nearbyYards]
      : [spec.yards];

    const [priorityCities, matchingSizeRows] = await Promise.all([
      getPriorityCities(db),
      db
        .select({
          operatorId: operatorSizes.operatorId,
          yards: operatorSizes.yards,
        })
        .from(operatorSizes)
        .innerJoin(operators, eq(operators.id, operatorSizes.operatorId))
        .where(
          and(
            inArray(operatorSizes.yards, matchYards),
            eq(operators.isPublished, true),
            eq(operators.isDemo, false),
            eq(operators.isBroker, false),
            eq(operators.verificationStatus, 'verified'),
          ),
        ),
    ]);

    const exactOperatorIds = new Set(
      matchingSizeRows.filter((r) => r.yards === spec.yards).map((r) => r.operatorId),
    );
    const nearbyOperatorIds = new Set(matchingSizeRows.map((r) => r.operatorId));

    return {
      spec,
      exactOperatorCount: exactOperatorIds.size,
      nearbyOperatorCount: nearbyOperatorIds.size,
      cities: priorityCities.map((c) => ({
        id: c.id,
        name: c.name,
        state: c.state,
        slug: c.slug,
        stateSlug: c.stateSlug,
      })),
    };
  });

export const getServicePageData = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    const spec = getServiceSpecBySlug(data.slug);
    if (!spec) return null;
    const db = getDb();
    const { filterCriteria } = spec;

    const [priorityCities, searchRes] = await Promise.all([
      getPriorityCities(db),
      searchOperators(db, {
        material: filterCriteria.material,
        sameDayOnly: filterCriteria.sameDayOnly,
        drivewayOnly: filterCriteria.drivewayOnly,
        size: filterCriteria.minYards,
        verifiedOnly: true,
        excludeBrokers: true,
        sort: 'quality',
        limit: 8,
      }),
    ]);

    return {
      spec,
      matchingOperatorCount: searchRes.totalCount,
      featuredOperators: searchRes.operators.map((op) => ({
        id: op.id,
        name: op.name,
        slug: op.slug,
        phone: op.phone,
        website: op.website,
        hq: op.hqCity && op.hqState ? `${op.hqCity}, ${op.hqState}` : null,
        price:
          op.pricingMin != null && op.pricingMax != null
            ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
            : null,
        sizes: op.sizes,
        sameDayCapable: Boolean(op.sameDayCapable),
        drivewaySuitable: Boolean(op.drivewaySuitable),
      })),
      cities: priorityCities.map((c) => ({
        id: c.id,
        name: c.name,
        state: c.state,
        slug: c.slug,
        stateSlug: c.stateSlug,
      })),
    };
  });

export const getStateData = createServerFn({ method: 'GET' })
  .validator(z.object({ state: z.string() }))
  .handler(async ({ data }) => {
    const db = getDb();
    const res = await getStateDirectory(db, data.state.toLowerCase());
    if (!res) return null;
    const name = stateName(res.state);
    return {
      state: { abbr: res.state, slug: res.stateSlug, name },
      cities: res.cities
        .map((city) => ({
          name: city.name,
          slug: city.slug,
          operatorCount: city.operatorCount,
        }))
        .sort((a, b) => b.operatorCount - a.operatorCount || a.name.localeCompare(b.name)),
      operators: res.operators.map((op) => ({
        name: op.name,
        slug: op.slug,
        phone: op.phone,
        website: op.website,
        hq: op.hqCity && op.hqState ? `${op.hqCity}, ${op.hqState}` : null,
        price:
          op.pricingMin != null && op.pricingMax != null
            ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
            : null,
        cityNames: op.cityNames,
      })),
    };
  });

const searchInputSchema = z.object({
  q: z.string().optional(),
  size: z.string().optional(),
  material: z.string().optional(),
  driveway: z.string().optional(),
  sameDay: z.string().optional(),
  verified: z.string().optional(),
  brokers: z.string().optional(),
  sort: z.enum(['quality', 'price', 'distance']).optional(),
});

export const getSearchData = createServerFn({ method: 'GET' })
  .validator(searchInputSchema)
  .handler(async ({ data }) => {
    const db = getDb();
    const q = data.q ?? '';
    const size = data.size ?? '';
    const material = data.material ?? '';
    const driveway = data.driveway ?? '';
    const sameDay = data.sameDay ?? '';
    const verified = data.verified ?? '1';
    const brokers = data.brokers ?? '0';
    const sort = data.sort ?? 'quality';

    const { operators: results, city, location, nameMatched } = await searchOperators(db, {
      q: q || undefined,
      size: size ? Number(size) : undefined,
      material: material || undefined,
      drivewayOnly: driveway === '1',
      sameDayOnly: sameDay === '1',
      verifiedOnly: verified !== '0',
      excludeBrokers: brokers !== '1',
      sort,
    });

    try {
      await db.insert(events).values({
        id: nanoid(),
        type: 'search',
        path: '/search',
        queryJson: JSON.stringify({
          q,
          size,
          material,
          count: results.length,
          matched: q ? (location?.kind ?? (nameMatched ? 'name' : 'none')) : undefined,
        }),
      });
    } catch {
      /* ignore */
    }

    return { operators: results, city, location, nameMatched };
  });

export const getCityData = createServerFn({ method: 'GET' })
  .validator(z.object({ state: z.string(), city: z.string() }))
  .handler(async ({ data }) => {
    const db = getDb();
    const res = await getCityWithOperators(
      db,
      data.state.toLowerCase(),
      data.city.toLowerCase(),
    );
    if (!res) return null;
    const [nearby, takesQuotes] = await Promise.all([
      getNearbyListedCities(db, res.city),
      cityHasLeadBuyers(env.DB, leadEnv(), res.city.id),
    ]);
    return { ...res, nearby, takesQuotes };
  });

export const getOperatorData = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    const db = getDb();
    const op = await getOperatorBySlug(db, data.slug);
    if (!op) return null;

    const hasPublishedPrice = op.pricingMin != null && op.pricingMax != null;
    const serviceCities = [
      ...new Map(
        op.serviceAreas
          .map((a) => a.city)
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
          .map((c) => [c.id, c] as const),
      ).values(),
    ];

    const primaryCity =
      serviceCities.find(
        (city) =>
          city.name.toLowerCase() === op.hqCity?.toLowerCase() &&
          (!op.hqState || city.state === op.hqState.toUpperCase()),
      ) ??
      serviceCities[0] ??
      null;

    const [areaAverage, nearbyResult, takesQuotes] = await Promise.all([
      !hasPublishedPrice && primaryCity ? getAreaPriceAverage(db, primaryCity.id, op.id) : null,
      primaryCity
        ? searchOperators(db, {
            state: primaryCity.state,
            citySlug: primaryCity.slug,
            verifiedOnly: true,
            excludeBrokers: true,
            sort: 'quality',
            limit: 5,
          })
        : null,
      primaryCity ? operatorCanBuyLeads(env.DB, leadEnv(), op.id) : false,
    ]);

    const otherOperators = (nearbyResult?.operators ?? [])
      .filter((other) => other.id !== op.id)
      .slice(0, 4)
      .map((other) => ({
        name: other.name,
        slug: other.slug,
        price:
          other.pricingMin != null && other.pricingMax != null
            ? `${formatCurrency(other.pricingMin)}–${formatCurrency(other.pricingMax)}`
            : null,
      }));

    return {
      op,
      hasPublishedPrice,
      takesQuotes,
      areaAverage,
      sizes: op.sizes.map((s) => s.yards).sort((a, b) => a - b),
      materials: op.materials.map((m) => m.material),
      cities: serviceCities
        .map((city) => ({
          label: `${city.name}, ${city.state}`,
          stateSlug: city.stateSlug,
          slug: city.slug,
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
      primaryCity: primaryCity
        ? {
            id: primaryCity.id,
            name: primaryCity.name,
            state: primaryCity.state,
            stateSlug: primaryCity.stateSlug,
            slug: primaryCity.slug,
            stateName: stateName(primaryCity.state),
          }
        : null,
      otherOperators,
    };
  });

export const getCompareData = createServerFn({ method: 'GET' })
  .validator(z.object({ ids: z.array(z.string()).max(4) }))
  .handler(async ({ data }) => {
    const ids = data.ids.map((s) => s.trim()).filter(Boolean).slice(0, 4);
    if (ids.length === 0) return { items: [] };

    const db = getDb();
    const rawRows = await db
      .select()
      .from(operators)
      .where(inArray(operators.id, ids));

    const ordered = ids
      .map((id) => rawRows.find((r) => r.id === id))
      .filter((r): r is (typeof rawRows)[number] => Boolean(r));

    if (ordered.length === 0) return { items: [] };

    const opIds = ordered.map((r) => r.id);
    const [sizesRows, matsRows] = await Promise.all([
      db.select().from(operatorSizes).where(inArray(operatorSizes.operatorId, opIds)),
      db.select().from(operatorMaterials).where(inArray(operatorMaterials.operatorId, opIds)),
    ]);

    const sizesByOp = new Map<string, number[]>();
    for (const s of sizesRows) {
      const arr = sizesByOp.get(s.operatorId) ?? [];
      arr.push(s.yards);
      sizesByOp.set(s.operatorId, arr);
    }

    const matsByOp = new Map<string, string[]>();
    for (const m of matsRows) {
      const arr = matsByOp.get(m.operatorId) ?? [];
      arr.push(m.material);
      matsByOp.set(m.operatorId, arr);
    }

    return {
      items: ordered.map((op) => ({
        operator: op,
        sizes: (sizesByOp.get(op.id) ?? []).sort((a, b) => a - b),
        materials: matsByOp.get(op.id) ?? [],
      })),
    };
  });
