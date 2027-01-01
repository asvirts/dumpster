import { and, asc, desc, eq, exists, inArray, isNotNull, notExists, or, sql, type SQL } from 'drizzle-orm';
import type { AppDb } from './db';
import {
  cities,
  operatorMaterials,
  operatorServiceAreas,
  operatorSizes,
  operators,
} from './schema';
import { distanceMiles } from './geo';
import { resolveLocation, zipCoords } from './location';
import { NEARBY_MILES } from './nearby';
import { placeKey } from './place-key';
import type { Place, ResolvedLocation } from './place-label';

/** Cloudflare D1 enforces a 100 bound-parameter ceiling per SQL statement; stay well below it. */
export const D1_IN_CHUNK_SIZE = 50;

export function chunkArray<T>(items: readonly T[], size = D1_IN_CHUNK_SIZE): T[][] {
  if (size <= 0) {
    throw new RangeError('chunk size must be positive');
  }
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export type SearchFilters = {
  q?: string;
  state?: string;
  citySlug?: string;
  zip?: string;
  size?: number;
  material?: string;
  drivewayOnly?: boolean;
  sameDayOnly?: boolean;
  verifiedOnly?: boolean;
  excludeBrokers?: boolean;
  sort?: 'quality' | 'price' | 'distance';
  limit?: number;
};

export type OperatorResult = {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  website: string | null;
  description: string | null;
  hqCity: string | null;
  hqState: string | null;
  hqLat: number | null;
  hqLng: number | null;
  pricingMin: number | null;
  pricingMax: number | null;
  pricingNotes: string | null;
  drivewaySuitable: boolean | null;
  drivewayNotes: string | null;
  sameDayCapable: boolean | null;
  isBroker: boolean;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  lastVerifiedAt: string | null;
  qualityScore: number | null;
  isDemo: boolean;
  sizes: number[];
  materials: string[];
  serviceCityNames: string[];
  distanceMiles?: number;
};

type City = typeof cities.$inferSelect;

export type SearchLocation = {
  /** The city page this search belongs to, if there is one. */
  city: City | null;
  /** Null when the text could not be matched to anywhere in the US. */
  resolved: ResolvedLocation | null;
};

/** Matches what a visitor typed to a place, and to one of our cities where possible. */
export async function findLocation(db: AppDb, q: string): Promise<SearchLocation> {
  const allCities = await db.select().from(cities);
  const cityFor = (name: string, state: string) =>
    allCities.find((c) => placeKey(c.name) === placeKey(name) && c.state === state) ?? null;

  // Our own cities win a bare name, so "Houston" or "New York" needs no state. Two of ours
  // with the same name (Portland, Charleston) is a real question.
  const byName = allCities.filter((c) => placeKey(c.name) === placeKey(q));
  if (byName.length === 1) {
    return { city: byName[0], resolved: { kind: 'place', place: cityPlace(byName[0]) } };
  }
  if (byName.length > 1) {
    return { city: null, resolved: { kind: 'ambiguous', options: byName.map(cityPlace) } };
  }

  const resolved = await resolveLocation(q);
  if (resolved?.kind === 'place') {
    return { city: cityFor(resolved.place.name, resolved.place.state), resolved };
  }
  if (!resolved) {
    // Cities that aren't postal places, such as "Long Island, NY".
    const own = allCities.find((c) => placeKey(`${c.name} ${c.state}`) === placeKey(q));
    if (own) return { city: own, resolved: { kind: 'place', place: cityPlace(own) } };
  }
  return { city: null, resolved };
}

function cityPlace(city: City): Place {
  return { name: city.name, state: city.state, lat: city.lat, lng: city.lng };
}

/** Our cities, haulers and service ZIPs within `NEARBY_MILES` of a point. */
async function findNearby(db: AppDb, place: Place) {
  const isNear = (lat: number | null, lng: number | null) =>
    lat != null && lng != null && distanceMiles(place.lat, place.lng, lat, lng) <= NEARBY_MILES;
  const [cityRows, operatorRows, zipRows] = await Promise.all([
    db.select({ id: cities.id, lat: cities.lat, lng: cities.lng }).from(cities),
    db
      .select({ id: operators.id, lat: operators.hqLat, lng: operators.hqLng })
      .from(operators)
      .where(and(eq(operators.isPublished, true), eq(operators.isDemo, false))),
    db
      .selectDistinct({ zip: operatorServiceAreas.zip })
      .from(operatorServiceAreas)
      .where(isNotNull(operatorServiceAreas.zip)),
  ]);
  const zips = await zipCoords(zipRows.flatMap((r) => r.zip ?? []));
  return {
    zips: zips.filter((z) => isNear(z.lat, z.lng)).flatMap((z) => z.zip ?? []),
    cityIds: cityRows.filter((c) => isNear(c.lat, c.lng)).map((c) => c.id),
    operatorIds: operatorRows.filter((o) => isNear(o.lat, o.lng)).map((o) => o.id),
  };
}

export async function searchOperators(
  db: AppDb,
  filters: SearchFilters,
): Promise<{
  operators: OperatorResult[];
  totalCount: number;
  city: City | null;
  /** What the search text matched; null when there was none or it matched nothing. */
  location: ResolvedLocation | null;
  /** The text is a hauler's name, even if the filters leave no results. */
  nameMatched: boolean;
}> {
  let city: City | null = null;
  let location: ResolvedLocation | null = null;
  let nameCondition: SQL | undefined;

  if (filters.citySlug && filters.state) {
    city =
      (await db.query.cities.findFirst({
        where: and(
          eq(cities.slug, filters.citySlug),
          eq(cities.state, filters.state.toUpperCase()),
        ),
      })) ?? null;
  } else if (filters.q) {
    ({ city, resolved: location } = await findLocation(db, filters.q));
  }

  const verifiedOnly = filters.verifiedOnly !== false;
  const excludeBrokers = filters.excludeBrokers !== false;

  // Public directory never shows demos/seeds — same bar as sitemap.
  const conditions = [eq(operators.isPublished, true), eq(operators.isDemo, false)];
  if (verifiedOnly) {
    conditions.push(eq(operators.verificationStatus, 'verified'));
  }
  if (excludeBrokers) {
    conditions.push(eq(operators.isBroker, false));
  }
  if (filters.drivewayOnly) {
    conditions.push(eq(operators.drivewaySuitable, true));
  }
  if (filters.sameDayOnly) {
    conditions.push(eq(operators.sameDayCapable, true));
  }

  // Filter relational tables via SQL EXISTS subqueries rather than IN(operatorIds):
  // Cloudflare D1 rejects any query with >100 bound parameters.
  const servesArea = (area: SQL | undefined) =>
    exists(
      db
        .select({ one: sql`1` })
        .from(operatorServiceAreas)
        .where(and(eq(operatorServiceAreas.operatorId, operators.id), area)),
    );

  if (location?.kind === 'place') {
    const { place } = location;
    const near = await findNearby(db, place);
    conditions.push(
      or(
        // One JSON parameter each, so a dense area can't pass D1's bound-parameter limit.
        sql`${operators.id} in (select value from json_each(${JSON.stringify(near.operatorIds)}))`,
        servesArea(
          sql`${operatorServiceAreas.cityId} in (select value from json_each(${JSON.stringify(near.cityIds)}))`,
        ),
        servesArea(
          sql`${operatorServiceAreas.zip} in (select value from json_each(${JSON.stringify(near.zips)}))`,
        ),
        place.zip ? servesArea(eq(operatorServiceAreas.zip, place.zip)) : undefined,
      )!,
    );
  } else if (location?.kind === 'state') {
    conditions.push(
      or(
        sql`upper(${operators.hqState}) = ${location.state}`,
        servesArea(
          sql`${operatorServiceAreas.cityId} in (select ${cities.id} from ${cities} where ${cities.state} = ${location.state})`,
        ),
      )!,
    );
  } else if (city) {
    conditions.push(servesArea(eq(operatorServiceAreas.cityId, city.id)));
  } else if (filters.q) {
    // Not a place we know: it may be a hauler's name. Never fall back to the whole country.
    // instr, not LIKE: D1 rejects LIKE patterns over 50 bytes, which broke long searches.
    const name = filters.q.trim().toLowerCase();
    nameCondition =
      name.length >= 3 ? sql`instr(lower(${operators.name}), ${name}) > 0` : sql`0`;
    conditions.push(nameCondition);
  } else if (filters.zip) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(operatorServiceAreas)
          .where(
            and(
              eq(operatorServiceAreas.operatorId, operators.id),
              eq(operatorServiceAreas.zip, filters.zip),
            ),
          ),
      ),
    );
  }

  if (filters.size) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(operatorSizes)
          .where(
            and(
              eq(operatorSizes.operatorId, operators.id),
              eq(operatorSizes.yards, filters.size),
            ),
          ),
      ),
    );
  }

  if (filters.material) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(operatorMaterials)
          .where(
            and(
              eq(operatorMaterials.operatorId, operators.id),
              eq(operatorMaterials.material, filters.material),
            ),
          ),
      ),
    );
  }

  const sort = filters.sort ?? 'quality';
  const orderBy =
    sort === 'price'
      ? [asc(operators.pricingMin), desc(operators.qualityScore)]
      : [desc(operators.qualityScore), asc(operators.pricingMin)];

  const effectiveLimit =
    filters.limit != null && filters.limit > 0 ? Math.floor(filters.limit) : 100;

  const whereClause = and(...conditions);
  const rows = await db
    .select()
    .from(operators)
    .where(whereClause)
    .orderBy(...orderBy)
    .limit(effectiveLimit);

  if (rows.length === 0) {
    const named = nameCondition
      ? await db
          .select({ id: operators.id })
          .from(operators)
          .where(
            and(eq(operators.isPublished, true), eq(operators.isDemo, false), nameCondition),
          )
          .limit(1)
      : [];
    return { operators: [], totalCount: 0, city, location, nameMatched: named.length > 0 };
  }

  const idChunks = chunkArray(
    rows.map((r) => r.id),
    D1_IN_CHUNK_SIZE,
  );
  const [sizeChunks, materialChunks, areaChunks, totalCount] = await Promise.all([
    Promise.all(
      idChunks.map((chunk) =>
        db.select().from(operatorSizes).where(inArray(operatorSizes.operatorId, chunk)),
      ),
    ),
    Promise.all(
      idChunks.map((chunk) =>
        db
          .select()
          .from(operatorMaterials)
          .where(inArray(operatorMaterials.operatorId, chunk)),
      ),
    ),
    Promise.all(
      idChunks.map((chunk) =>
        db
          .select({
            operatorId: operatorServiceAreas.operatorId,
            cityName: cities.name,
            state: cities.state,
          })
          .from(operatorServiceAreas)
          .leftJoin(cities, eq(operatorServiceAreas.cityId, cities.id))
          .where(inArray(operatorServiceAreas.operatorId, chunk)),
      ),
    ),
    rows.length === effectiveLimit
      ? db
          .select({ c: sql<number>`count(*)` })
          .from(operators)
          .where(whereClause)
          .then((r) => Number(r[0]?.c ?? rows.length))
      : Promise.resolve(rows.length),
  ]);

  const sizes = sizeChunks.flat();
  const materials = materialChunks.flat();
  const areas = areaChunks.flat();

  const sizesByOp = groupBy(sizes, (s) => s.operatorId, (s) => s.yards);
  const matsByOp = groupBy(materials, (m) => m.operatorId, (m) => m.material);
  const citiesByOp = groupBy(
    areas.filter((a) => a.cityName),
    (a) => a.operatorId,
    (a) => `${a.cityName}, ${a.state}`,
  );

  let results: OperatorResult[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    phone: r.phone,
    website: r.website,
    description: r.description,
    hqCity: r.hqCity,
    hqState: r.hqState,
    hqLat: r.hqLat,
    hqLng: r.hqLng,
    pricingMin: r.pricingMin,
    pricingMax: r.pricingMax,
    pricingNotes: r.pricingNotes,
    drivewaySuitable: r.drivewaySuitable,
    drivewayNotes: r.drivewayNotes,
    sameDayCapable: r.sameDayCapable,
    isBroker: r.isBroker,
    verificationStatus: r.verificationStatus,
    lastVerifiedAt: r.lastVerifiedAt,
    qualityScore: r.qualityScore,
    isDemo: r.isDemo,
    sizes: (sizesByOp.get(r.id) ?? []).sort((a, b) => a - b),
    materials: matsByOp.get(r.id) ?? [],
    serviceCityNames: [...new Set(citiesByOp.get(r.id) ?? [])],
  }));

  const origin = location?.kind === 'place' ? location.place : city;
  if (origin && (sort === 'distance' || sort === 'quality')) {
    results = results.map((r) => {
      if (r.hqLat != null && r.hqLng != null) {
        return {
          ...r,
          distanceMiles: distanceMiles(origin.lat, origin.lng, r.hqLat, r.hqLng),
        };
      }
      return r;
    });
    if (sort === 'distance') {
      results.sort(
        (a, b) => (a.distanceMiles ?? 9999) - (b.distanceMiles ?? 9999),
      );
    }
  }

  return { operators: results, totalCount, city, location, nameMatched: Boolean(nameCondition) };
}

export async function getOperatorBySlug(db: AppDb, slug: string) {
  const op = await db.query.operators.findFirst({
    where: and(
      eq(operators.slug, slug),
      eq(operators.isPublished, true),
      eq(operators.isDemo, false),
    ),
    with: {
      sizes: true,
      materials: true,
      serviceAreas: { with: { city: true } },
    },
  });
  return op ?? null;
}

/** Fewer companies than this and the "average" is really one company's price. */
const MIN_AREA_SAMPLE = 2;

export type AreaPriceAverage = {
  cityName: string;
  state: string;
  companies: number;
  avgMin: number;
  avgMax: number;
};

/**
 * Average of the published price ranges of other companies serving a city.
 * Only operators with a price range count (ranges are validated against the
 * company's own site). Returns null when too few companies publish prices.
 */
export async function getAreaPriceAverage(
  db: AppDb,
  cityId: string,
  excludeOperatorId: string,
): Promise<AreaPriceAverage | null> {
  const [row] = await db
    .select({
      cityName: cities.name,
      state: cities.state,
      companies: sql<number>`count(distinct ${operators.id})`,
      avgMin: sql<number | null>`avg(${operators.pricingMin})`,
      avgMax: sql<number | null>`avg(${operators.pricingMax})`,
    })
    .from(operatorServiceAreas)
    .innerJoin(operators, eq(operators.id, operatorServiceAreas.operatorId))
    .innerJoin(cities, eq(cities.id, operatorServiceAreas.cityId))
    .where(
      and(
        eq(operatorServiceAreas.cityId, cityId),
        eq(operators.isPublished, true),
        eq(operators.isDemo, false),
        eq(operators.isBroker, false),
        sql`${operators.id} <> ${excludeOperatorId}`,
        sql`${operators.pricingMin} is not null`,
        sql`${operators.pricingMax} is not null`,
      ),
    )
    .groupBy(cities.id);

  if (!row || row.companies < MIN_AREA_SAMPLE || row.avgMin == null || row.avgMax == null) {
    return null;
  }
  const round5 = (n: number) => Math.round(n / 5) * 5;
  return {
    cityName: row.cityName,
    state: row.state,
    companies: row.companies,
    avgMin: round5(row.avgMin),
    avgMax: round5(row.avgMax),
  };
}

export async function getOperatorById(db: AppDb, id: string) {
  return (
    (await db.query.operators.findFirst({
      where: eq(operators.id, id),
      with: {
        sizes: true,
        materials: true,
        serviceAreas: { with: { city: true } },
      },
    })) ?? null
  );
}

export async function getCityWithOperators(
  db: AppDb,
  stateSlug: string,
  citySlug: string,
) {
  const city = await db.query.cities.findFirst({
    where: and(eq(cities.stateSlug, stateSlug), eq(cities.slug, citySlug)),
  });
  if (!city) return null;

  const { operators: ops } = await searchOperators(db, {
    state: city.state,
    citySlug: city.slug,
    verifiedOnly: true,
    excludeBrokers: true,
    sort: 'quality',
  });

  return { city, operators: ops };
}

export async function getPriorityCities(db: AppDb) {
  return db
    .select()
    .from(cities)
    .where(
      and(
        eq(cities.isPriority, true),
        exists(
          db
            .select({ one: sql`1` })
            .from(operatorServiceAreas)
            .innerJoin(operators, eq(operators.id, operatorServiceAreas.operatorId))
            .where(
              and(
                eq(operatorServiceAreas.cityId, cities.id),
                eq(operators.isPublished, true),
                eq(operators.isDemo, false),
                eq(operators.isBroker, false),
                eq(operators.verificationStatus, 'verified'),
              ),
            ),
        ),
      ),
    )
    .orderBy(asc(cities.state), asc(cities.name));
}

export type ListedStateSummary = {
  state: string;
  stateSlug: string;
  cityCount: number;
  operatorCount: number;
};

/**
 * Verified, non-broker published operators that serve only ZIP codes, not a city we have a page
 * for. No city page lists them, so state pages do, under their HQ state.
 */
export async function getZipOnlyOperators(db: AppDb, stateSlug?: string) {
  return db
    .select({
      id: operators.id,
      name: operators.name,
      slug: operators.slug,
      phone: operators.phone,
      website: operators.website,
      hqCity: operators.hqCity,
      hqState: operators.hqState,
      pricingMin: operators.pricingMin,
      pricingMax: operators.pricingMax,
      lastVerifiedAt: operators.lastVerifiedAt,
      updatedAt: operators.updatedAt,
    })
    .from(operators)
    .where(
      and(
        eq(operators.isPublished, true),
        eq(operators.isDemo, false),
        eq(operators.isBroker, false),
        eq(operators.verificationStatus, 'verified'),
        // The state page exists only when the state has a city row.
        exists(
          db
            .select({ one: sql`1` })
            .from(cities)
            .where(sql`${cities.stateSlug} = lower(${operators.hqState})`),
        ),
        notExists(
          db
            .select({ one: sql`1` })
            .from(operatorServiceAreas)
            .where(
              and(
                eq(operatorServiceAreas.operatorId, operators.id),
                sql`${operatorServiceAreas.cityId} is not null`,
              ),
            ),
        ),
        stateSlug ? sql`lower(${operators.hqState}) = ${stateSlug}` : undefined,
      ),
    );
}

/**
 * Every state with at least one verified, non-broker published operator, along with city and
 * operator counts. Powers homepage/footer internal linking to state directory pages.
 */
export async function getListedStates(db: AppDb): Promise<ListedStateSummary[]> {
  const rows = await db
    .select({
      state: cities.state,
      stateSlug: cities.stateSlug,
      cityCount: sql<number>`count(distinct ${cities.id})`,
      operatorCount: sql<number>`count(distinct ${operators.id})`,
    })
    .from(cities)
    .innerJoin(operatorServiceAreas, eq(operatorServiceAreas.cityId, cities.id))
    .innerJoin(operators, eq(operators.id, operatorServiceAreas.operatorId))
    .where(
      and(
        eq(operators.isPublished, true),
        eq(operators.isDemo, false),
        eq(operators.isBroker, false),
        eq(operators.verificationStatus, 'verified'),
      ),
    )
    .groupBy(cities.state, cities.stateSlug)
    .orderBy(asc(cities.state));

  const byState = new Map(rows.map((r) => [r.stateSlug, r]));
  for (const op of await getZipOnlyOperators(db)) {
    const state = op.hqState!.toUpperCase();
    const stateSlug = state.toLowerCase();
    const row = byState.get(stateSlug) ?? { state, stateSlug, cityCount: 0, operatorCount: 0 };
    byState.set(stateSlug, { ...row, operatorCount: Number(row.operatorCount) + 1 });
  }
  return [...byState.values()].sort((a, b) => a.state.localeCompare(b.state));
}

export type ListedCitySummary = {
  id: string;
  name: string;
  slug: string;
  state: string;
  stateSlug: string;
  operatorCount: number;
};

export async function getTopListedCities(
  db: AppDb,
  limit = 24,
): Promise<ListedCitySummary[]> {
  const rows = await db
    .select({
      id: cities.id,
      name: cities.name,
      slug: cities.slug,
      state: cities.state,
      stateSlug: cities.stateSlug,
      operatorCount: sql<number>`count(distinct ${operators.id})`,
    })
    .from(cities)
    .innerJoin(operatorServiceAreas, eq(operatorServiceAreas.cityId, cities.id))
    .innerJoin(operators, eq(operators.id, operatorServiceAreas.operatorId))
    .where(
      and(
        eq(operators.isPublished, true),
        eq(operators.isDemo, false),
        eq(operators.isBroker, false),
        eq(operators.verificationStatus, 'verified'),
      ),
    )
    .groupBy(cities.id, cities.name, cities.slug, cities.state, cities.stateSlug)
    .orderBy(sql`count(distinct ${operators.id}) desc`, asc(cities.name))
    .limit(limit);

  return rows.map((r) => ({
    ...r,
    operatorCount: Number(r.operatorCount),
  }));
}

function groupBy<T, K extends string, V>(
  items: T[],
  keyFn: (item: T) => K,
  valFn: (item: T) => V,
): Map<K, V[]> {
  const map = new Map<K, V[]>();
  for (const item of items) {
    const k = keyFn(item);
    const arr = map.get(k) ?? [];
    arr.push(valFn(item));
    map.set(k, arr);
  }
  return map;
}

/**
 * State landing data: every city in the state with its verified-operator count, plus the
 * verified, non-broker operators serving any of them (same public bar as city pages) or
 * based in the state and serving only ZIP codes outside those cities.
 * Null when the state has no cities.
 */
export async function getStateDirectory(db: AppDb, stateSlug: string) {
  const stateCities = await db
    .select({
      id: cities.id,
      name: cities.name,
      state: cities.state,
      slug: cities.slug,
      stateSlug: cities.stateSlug,
      updatedAt: cities.updatedAt,
    })
    .from(cities)
    .where(eq(cities.stateSlug, stateSlug))
    .orderBy(asc(cities.name));
  if (stateCities.length === 0) return null;

  const rows = await db
    .select({
      cityId: operatorServiceAreas.cityId,
      id: operators.id,
      name: operators.name,
      slug: operators.slug,
      phone: operators.phone,
      website: operators.website,
      hqCity: operators.hqCity,
      hqState: operators.hqState,
      pricingMin: operators.pricingMin,
      pricingMax: operators.pricingMax,
    })
    .from(operatorServiceAreas)
    .innerJoin(operators, eq(operators.id, operatorServiceAreas.operatorId))
    // Filter by state in SQL, not by a list of city ids: D1 allows at most 100 bound parameters.
    .innerJoin(cities, eq(cities.id, operatorServiceAreas.cityId))
    .where(
      and(
        eq(cities.stateSlug, stateSlug),
        eq(operators.isPublished, true),
        eq(operators.isDemo, false),
        eq(operators.isBroker, false),
        eq(operators.verificationStatus, 'verified'),
      ),
    );

  const opsByCity = groupBy(
    rows,
    (r) => r.cityId as string,
    (r) => r.id,
  );
  const operatorsById = new Map<string, (typeof rows)[number] & { cityNames: string[] }>();
  const cityName = new Map(stateCities.map((c) => [c.id, c.name]));
  for (const r of rows) {
    const existing = operatorsById.get(r.id) ?? { ...r, cityNames: [] };
    const name = cityName.get(r.cityId as string);
    if (name && !existing.cityNames.includes(name)) existing.cityNames.push(name);
    operatorsById.set(r.id, existing);
  }

  for (const { lastVerifiedAt: _verified, updatedAt: _updated, ...op } of await getZipOnlyOperators(
    db,
    stateSlug,
  )) {
    operatorsById.set(op.id, { ...op, cityId: null, cityNames: [] });
  }

  return {
    state: stateCities[0].state,
    stateSlug,
    cities: stateCities.map((c) => ({ ...c, operatorCount: new Set(opsByCity.get(c.id) ?? []).size })),
    operators: [...operatorsById.values()]
      .sort((a, b) => b.cityNames.length - a.cityNames.length || a.name.localeCompare(b.name))
      .map(({ cityId: _cityId, ...op }) => op),
  };
}

/**
 * Other cities with at least one verified public operator, nearest first, within `maxMiles`
 * of the given city. Feeds the "Nearby cities" links on city pages.
 */
export async function getNearbyListedCities(
  db: AppDb,
  from: { id: string; lat: number; lng: number },
  { limit = 6, maxMiles = 300 }: { limit?: number; maxMiles?: number } = {},
) {
  const rows = await db
    .selectDistinct({
      id: cities.id,
      name: cities.name,
      state: cities.state,
      slug: cities.slug,
      stateSlug: cities.stateSlug,
      lat: cities.lat,
      lng: cities.lng,
    })
    .from(cities)
    .innerJoin(operatorServiceAreas, eq(operatorServiceAreas.cityId, cities.id))
    .innerJoin(operators, eq(operators.id, operatorServiceAreas.operatorId))
    .where(
      and(
        eq(operators.isPublished, true),
        eq(operators.isDemo, false),
        eq(operators.isBroker, false),
        eq(operators.verificationStatus, 'verified'),
      ),
    );

  return rows
    .filter((c) => c.id !== from.id)
    .map((c) => ({
      name: c.name,
      state: c.state,
      slug: c.slug,
      stateSlug: c.stateSlug,
      miles: Math.round(distanceMiles(from.lat, from.lng, c.lat, c.lng)),
    }))
    .filter((c) => c.miles <= maxMiles)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, limit);
}
