import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import type { AppDb } from './db';
import * as schema from './schema';
import {
  D1_IN_CHUNK_SIZE,
  chunkArray,
  getListedStates,
  getPriorityCities,
  getStateDirectory,
  searchOperators,
} from './search';

const D1_MAX_BOUND_PARAMS = 100;

function createTestDb() {
  const sqlite = new Database(':memory:');
  sqlite.exec(`
    CREATE TABLE cities (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      state TEXT NOT NULL,
      slug TEXT NOT NULL,
      state_slug TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      local_permit_summary TEXT,
      typical_pricing_notes TEXT,
      special_rules TEXT,
      is_priority INTEGER DEFAULT 0 NOT NULL,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')) NOT NULL
    );
    CREATE TABLE operators (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      website TEXT,
      description TEXT,
      hq_city TEXT,
      hq_state TEXT,
      hq_lat REAL,
      hq_lng REAL,
      pricing_min REAL,
      pricing_max REAL,
      pricing_notes TEXT,
      included_tonnage REAL,
      overage_rate REAL,
      driveway_suitable INTEGER DEFAULT 0,
      driveway_notes TEXT,
      same_day_capable INTEGER DEFAULT 0,
      is_broker INTEGER DEFAULT 0 NOT NULL,
      verification_status TEXT DEFAULT 'pending' NOT NULL,
      last_verified_at TEXT,
      verified_by TEXT,
      verification_notes TEXT,
      insurance_verified INTEGER DEFAULT 0,
      license_notes TEXT,
      quality_score REAL DEFAULT 50,
      is_published INTEGER DEFAULT 0 NOT NULL,
      is_demo INTEGER DEFAULT 0 NOT NULL,
      org_id TEXT,
      claim_status TEXT DEFAULT 'unclaimed' NOT NULL,
      claim_requested_at TEXT,
      claim_requested_by_user_id TEXT,
      claim_message TEXT,
      claim_requested_by_email TEXT,
      lead_notify_email TEXT,
      stripe_customer_id TEXT,
      complimentary_leads_remaining INTEGER DEFAULT 1 NOT NULL,
      lead_emails_opt_out INTEGER DEFAULT 0 NOT NULL,
      auto_unlock_enabled INTEGER DEFAULT 0 NOT NULL,
      auto_unlock_weekly_cap INTEGER DEFAULT 10 NOT NULL,
      stripe_payment_method_id TEXT,
      stripe_payment_method_label TEXT,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')) NOT NULL
    );
    CREATE TABLE operator_sizes (
      id TEXT PRIMARY KEY NOT NULL,
      operator_id TEXT NOT NULL,
      yards INTEGER NOT NULL
    );
    CREATE TABLE operator_materials (
      id TEXT PRIMARY KEY NOT NULL,
      operator_id TEXT NOT NULL,
      material TEXT NOT NULL
    );
    CREATE TABLE operator_service_areas (
      id TEXT PRIMARY KEY NOT NULL,
      operator_id TEXT NOT NULL,
      city_id TEXT,
      zip TEXT
    );
  `);

  const recordedQueries: Array<{ query: string; paramCount: number }> = [];
  const db = drizzle(sqlite, {
    schema,
    logger: {
      logQuery(query, params) {
        recordedQueries.push({ query, paramCount: params.length });
        if (params.length > D1_MAX_BOUND_PARAMS) {
          throw new Error(
            `Query exceeded Cloudflare D1 ${D1_MAX_BOUND_PARAMS} bound-parameter limit (${params.length}): ${query}`,
          );
        }
      },
    },
  }) as unknown as AppDb;

  return { sqlite, db, recordedQueries };
}

function seedManyOperators(sqlite: Database, count: number) {
  sqlite
    .prepare(
      `INSERT INTO cities (id, name, state, slug, state_slug, lat, lng, is_priority)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run('city-htx', 'Houston', 'TX', 'houston', 'tx', 29.7604, -95.3698, 1);

  const insertOp = sqlite.prepare(
    `INSERT INTO operators (
       id, name, slug, hq_city, hq_state, hq_lat, hq_lng,
       pricing_min, pricing_max, driveway_suitable, same_day_capable,
       is_broker, verification_status, quality_score, is_published, is_demo
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertSize = sqlite.prepare(
    `INSERT INTO operator_sizes (id, operator_id, yards) VALUES (?, ?, ?)`,
  );
  const insertMat = sqlite.prepare(
    `INSERT INTO operator_materials (id, operator_id, material) VALUES (?, ?, ?)`,
  );
  const insertArea = sqlite.prepare(
    `INSERT INTO operator_service_areas (id, operator_id, city_id, zip) VALUES (?, ?, ?, ?)`,
  );

  for (let i = 1; i <= count; i++) {
    const id = `op-${i}`;
    insertOp.run(
      id,
      `Hauler ${i}`,
      `hauler-${i}`,
      'Houston',
      'TX',
      29.76,
      -95.37,
      300 + i,
      500 + i,
      1,
      i % 2 === 0 ? 1 : 0,
      0,
      'verified',
      1000 - i,
      1,
      0,
    );
    insertSize.run(`sz-${i}-20`, id, 20);
    if (i % 3 === 0) insertSize.run(`sz-${i}-30`, id, 30);
    insertMat.run(`mat-${i}-construction`, id, 'construction');
    if (i % 4 === 0) insertMat.run(`mat-${i}-concrete`, id, 'concrete');
    insertArea.run(`area-${i}`, id, 'city-htx', '77001');
  }
}

describe('chunkArray', () => {
  test('splits arrays into D1-safe slices and handles empty / edge cases', () => {
    expect(chunkArray([], 50)).toEqual([]);
    expect(chunkArray([1, 2, 3], 50)).toEqual([[1, 2, 3]]);
    expect(chunkArray([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(() => chunkArray([1], 0)).toThrow(RangeError);
  });
});

describe('searchOperators under D1 100 bound-parameter limit', () => {
  test('handles >100 matching operators on material, size, city, and ZIP filters without exceeding D1 param limit', async () => {
    const { sqlite, db, recordedQueries } = createTestDb();
    const totalSeeded = 135;
    seedManyOperators(sqlite, totalSeeded);

    // Full search page (default limit=100) matching all 135 construction operators.
    const fullRes = await searchOperators(db, {
      material: 'construction',
      verifiedOnly: true,
      excludeBrokers: true,
      sort: 'quality',
    });

    expect(fullRes.operators.length).toBe(100);
    expect(fullRes.totalCount).toBe(totalSeeded);
    expect(fullRes.operators[0]?.id).toBe('op-1');
    expect(fullRes.operators[0]?.sizes).toContain(20);
    expect(fullRes.operators[0]?.materials).toContain('construction');
    expect(fullRes.operators[0]?.serviceCityNames).toEqual(['Houston, TX']);
    expect(fullRes.operators[99]?.id).toBe('op-100');
    expect(fullRes.operators[99]?.sizes).toContain(20);

    // Service page pattern (limit=8) still returns exact nationwide totalCount > 100.
    const serviceRes = await searchOperators(db, {
      material: 'construction',
      verifiedOnly: true,
      excludeBrokers: true,
      sort: 'quality',
      limit: 8,
    });

    expect(serviceRes.operators.length).toBe(8);
    expect(serviceRes.totalCount).toBe(totalSeeded);

    // Combined city + size + material + sameDay filters.
    const comboRes = await searchOperators(db, {
      state: 'TX',
      citySlug: 'houston',
      size: 30,
      material: 'concrete',
      sameDayOnly: true,
      verifiedOnly: true,
      excludeBrokers: true,
    });

    // Multiples of lcm(2, 3, 4) = 12 in 1..135 -> floor(135 / 12) = 11.
    expect(comboRes.operators.length).toBe(11);
    expect(comboRes.totalCount).toBe(11);
    expect(comboRes.city?.slug).toBe('houston');
    expect(comboRes.operators.every((op) => op.sizes.includes(30))).toBe(true);
    expect(comboRes.operators.every((op) => op.materials.includes('concrete'))).toBe(true);

    // ZIP filter when no city matches directly.
    const zipRes = await searchOperators(db, {
      zip: '77001',
      size: 20,
      verifiedOnly: true,
      excludeBrokers: true,
      limit: 10,
    });
    expect(zipRes.operators.length).toBe(10);
    expect(zipRes.totalCount).toBe(totalSeeded);

    // Every single query issued across all searches stayed <= D1_IN_CHUNK_SIZE (well below 100).
    expect(recordedQueries.length).toBeGreaterThan(0);
    for (const q of recordedQueries) {
      expect(q.paramCount).toBeLessThanOrEqual(D1_IN_CHUNK_SIZE);
    }

    sqlite.close();
  });

  test('getStateDirectory returns operator phone and website and distinguishes active vs empty cities', async () => {
    const { sqlite, db } = createTestDb();
    sqlite
      .prepare(
        `INSERT INTO cities (id, name, state, slug, state_slug, lat, lng, is_priority)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run('city-austin', 'Austin', 'TX', 'austin', 'tx', 30.2672, -97.7431, 1);
    sqlite
      .prepare(
        `INSERT INTO cities (id, name, state, slug, state_slug, lat, lng, is_priority)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run('city-empty', 'Waco', 'TX', 'waco', 'tx', 31.5493, -97.1467, 0);

    sqlite
      .prepare(
        `INSERT INTO operators (
           id, name, slug, phone, website, hq_city, hq_state,
           pricing_min, pricing_max, is_broker, verification_status,
           quality_score, is_published, is_demo
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        'op-atx-1',
        'Capital Roll-Off',
        'capital-roll-off',
        '512-555-0142',
        'https://capitalrolloff.example.com',
        'Austin',
        'TX',
        325,
        550,
        0,
        'verified',
        90,
        1,
        0,
      );
    sqlite
      .prepare(
        `INSERT INTO operator_service_areas (id, operator_id, city_id, zip) VALUES (?, ?, ?, ?)`,
      )
      .run('area-atx-1', 'op-atx-1', 'city-austin', '78701');

    const res = await getStateDirectory(db, 'tx');
    expect(res).not.toBeNull();
    expect(res!.operators).toHaveLength(1);
    expect(res!.operators[0]?.phone).toBe('512-555-0142');
    expect(res!.operators[0]?.website).toBe('https://capitalrolloff.example.com');

    const activeCities = res!.cities.filter((c) => c.operatorCount > 0);
    const emptyCities = res!.cities.filter((c) => c.operatorCount === 0);
    expect(activeCities.map((c) => c.slug)).toEqual(['austin']);
    expect(emptyCities.map((c) => c.slug)).toEqual(['waco']);

    sqlite.close();
  });

  test('haulers that serve only ZIP codes are listed under their home state', async () => {
    const { sqlite, db } = createTestDb();
    sqlite.exec(`
      INSERT INTO cities (id, name, state, slug, state_slug, lat, lng) VALUES
        ('chi', 'Chicago', 'IL', 'chicago', 'il', 41.9, -87.6),
        ('ric', 'Richmond', 'VA', 'richmond', 'va', 37.5, -77.4);
      INSERT INTO operators (id, name, slug, hq_state, verification_status, is_published, is_broker) VALUES
        ('city', 'City Co', 'city-co', 'IL', 'verified', 1, 0),
        ('zip-il', 'Zip IL', 'zip-il', 'IL', 'verified', 1, 0),
        ('zip-va', 'Zip VA', 'zip-va', 'VA', 'verified', 1, 0),
        ('no-page', 'No State Page', 'no-page', 'WY', 'verified', 1, 0),
        ('hidden', 'Hidden', 'hidden', 'IL', 'verified', 0, 0),
        ('pending', 'Pending', 'pending', 'IL', 'pending', 1, 0),
        ('broker', 'Broker', 'broker', 'IL', 'verified', 1, 1);
      INSERT INTO operator_service_areas (id, operator_id, city_id, zip) VALUES
        ('a1', 'city', 'chi', NULL), ('a2', 'city', NULL, '60134'),
        ('a3', 'zip-il', NULL, '60134'), ('a4', 'zip-va', NULL, '20175');
    `);

    const il = await getStateDirectory(db, 'il');
    expect(il!.operators.map((o) => o.slug)).toEqual(['city-co', 'zip-il']);
    const va = await getStateDirectory(db, 'va');
    expect(va!.operators.map((o) => o.slug)).toEqual(['zip-va']);

    const states = await getListedStates(db);
    expect(states.map((s) => [s.stateSlug, s.cityCount, s.operatorCount])).toEqual([
      ['il', 1, 2],
      ['va', 0, 1],
    ]);

    sqlite.close();
  });
});

describe('searching by location', () => {
  function seedPlaces(sqlite: Database) {
    const city = sqlite.prepare(
      `INSERT INTO cities (id, name, state, slug, state_slug, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    city.run('city-phl', 'Philadelphia', 'PA', 'philadelphia', 'pa', 39.953, -75.165);
    city.run('city-pit', 'Pittsburgh', 'PA', 'pittsburgh', 'pa', 40.441, -79.996);
    city.run('city-pme', 'Portland', 'ME', 'portland', 'me', 43.66, -70.256);
    city.run('city-por', 'Portland', 'OR', 'portland', 'or', 45.515, -122.678);
    city.run('city-sea', 'Seattle', 'WA', 'seattle', 'wa', 47.606, -122.332);
    const op = sqlite.prepare(
      `INSERT INTO operators (id, name, slug, hq_state, hq_lat, hq_lng, verification_status, is_published)
       VALUES (?, ?, ?, ?, ?, ?, 'verified', 1)`,
    );
    op.run('op-phl', 'Philly Bins', 'philly-bins', 'PA', 39.953, -75.165);
    op.run('op-sea', 'Sound Haulers', 'sound-haulers', 'WA', 47.606, -122.332);
    // Lowercase state on purpose: the admin form accepts it.
    op.run('op-zip', 'Zip Only Hauling', 'zip-only-hauling', 'va', null, null);
    const area = sqlite.prepare(
      `INSERT INTO operator_service_areas (id, operator_id, city_id, zip) VALUES (?, ?, ?, ?)`,
    );
    area.run('a1', 'op-phl', 'city-phl', null);
    area.run('a2', 'op-sea', 'city-sea', null);
    area.run('a3', 'op-zip', null, '20175');
  }

  const cases: Array<[q: string, ids: string[], city: string | null]> = [
    ['19103', ['op-phl'], 'Philadelphia'],
    ['Philadelphia', ['op-phl'], 'Philadelphia'],
    // A suburb we have no page for still finds haulers nearby.
    ['Wynnewood, PA', ['op-phl'], null],
    ['20175', ['op-zip'], null],
    // A hauler with only service ZIPs is found from its town too.
    ['Leesburg, VA', ['op-zip'], null],
    ['va', ['op-zip'], null],
    // Two of our cities share the name, so the page asks which.
    ['Portland', [], null],
    ['Portland, OR', [], 'Portland'],
    ['pa', ['op-phl'], null],
    ['philly bins', ['op-phl'], null],
    // Nothing near, or not a place: no haulers, never the whole country.
    ['15084', [], null],
    ['Pittsburgh, PA', [], 'Pittsburgh'],
    ['or', [], null],
    ['{search_term_string}', [], null],
    // Longer than the 50 bytes D1 allows in a LIKE pattern.
    ['12345 Example Avenue Apartment 12, Wynnewood, Pennsylvania 19096', ['op-phl'], null],
  ];

  for (const [q, ids, city] of cases) {
    test(q, async () => {
      const { sqlite, db } = createTestDb();
      seedPlaces(sqlite);
      const res = await searchOperators(db, { q });
      expect(res.operators.map((o) => o.id)).toEqual(ids);
      expect(res.city?.name ?? null).toBe(city);
      sqlite.close();
    });
  }

  test('tells a filtered-out hauler name from unknown text', async () => {
    const { sqlite, db } = createTestDb();
    seedPlaces(sqlite);
    const filtered = await searchOperators(db, { q: 'philly bins', size: 40 });
    expect([filtered.operators.length, filtered.nameMatched]).toEqual([0, true]);
    const unknown = await searchOperators(db, { q: 'asdfgh' });
    expect([unknown.operators.length, unknown.nameMatched]).toEqual([0, false]);
    sqlite.close();
  });
});

describe('getPriorityCities', () => {
  test('returns only priority cities with at least one verified published non-broker non-demo operator', async () => {
    const { sqlite, db } = createTestDb();
    sqlite.exec(`
      INSERT INTO cities (id, name, state, slug, state_slug, lat, lng, is_priority) VALUES
        ('c-atx', 'Austin', 'TX', 'austin', 'tx', 30.267, -97.743, 1),
        ('c-den', 'Denver', 'CO', 'denver', 'co', 39.739, -104.99, 1),
        ('c-empty', 'Empty Priority', 'FL', 'empty-priority', 'fl', 25.76, -80.19, 1),
        ('c-pending', 'Pending Only', 'GA', 'pending-only', 'ga', 33.749, -84.388, 1),
        ('c-broker', 'Broker Only', 'AZ', 'broker-only', 'az', 33.448, -112.074, 1),
        ('c-demo', 'Demo Only', 'NC', 'demo-only', 'nc', 35.227, -80.843, 1),
        ('c-unpub', 'Unpub Only', 'WA', 'unpub-only', 'wa', 47.606, -122.332, 1),
        ('c-nonprio', 'Waco', 'TX', 'waco', 'tx', 31.549, -97.147, 0);

      INSERT INTO operators (id, name, slug, verification_status, is_published, is_broker, is_demo) VALUES
        ('op-atx-1', 'Austin One', 'austin-one', 'verified', 1, 0, 0),
        ('op-atx-2', 'Austin Two', 'austin-two', 'verified', 1, 0, 0),
        ('op-den-1', 'Denver One', 'denver-one', 'verified', 1, 0, 0),
        ('op-pend', 'Pending Op', 'pending-op', 'pending', 1, 0, 0),
        ('op-brok', 'Broker Op', 'broker-op', 'verified', 1, 1, 0),
        ('op-demo', 'Demo Op', 'demo-op', 'verified', 1, 0, 1),
        ('op-unpub', 'Unpub Op', 'unpub-op', 'verified', 0, 0, 0),
        ('op-waco', 'Waco Op', 'waco-op', 'verified', 1, 0, 0);

      INSERT INTO operator_service_areas (id, operator_id, city_id, zip) VALUES
        ('a1', 'op-atx-1', 'c-atx', NULL),
        ('a2', 'op-atx-2', 'c-atx', NULL),
        ('a3', 'op-den-1', 'c-den', NULL),
        ('a4', 'op-pend', 'c-pending', NULL),
        ('a5', 'op-brok', 'c-broker', NULL),
        ('a6', 'op-demo', 'c-demo', NULL),
        ('a7', 'op-unpub', 'c-unpub', NULL),
        ('a8', 'op-waco', 'c-nonprio', NULL);
    `);

    const result = await getPriorityCities(db);
    // Ordered by state ASC, name ASC and deduplicated (Austin has 2 operators -> appears once)
    expect(result.map((c) => `${c.slug}/${c.stateSlug}`)).toEqual(['denver/co', 'austin/tx']);
    sqlite.close();
  });
});
