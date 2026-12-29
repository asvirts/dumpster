/**
 * Runs the lead SQL against real SQLite with the migrations applied, so "first payment wins,
 * others are refunded" is checked against the actual statements.
 */
import { Database } from 'bun:sqlite';
import { afterEach, beforeEach, expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type Stripe from 'stripe';
import type { LeadEnv } from './email';
import { leadInputSchema } from './rules';
import {
  CHECKOUT_KIND,
  cityHasLeadBuyers,
  fulfillUnlock,
  getOfferByToken,
  operatorCanBuyLeads,
  optOutByToken,
  runLeadJob,
  submitLead,
  unlockPageData,
} from './store';

const MIGRATIONS = join(import.meta.dir, '../../../migrations');

function fakeD1(sqlite: Database): D1Database {
  const prepare = (sql: string, args: unknown[] = []) => ({
    bind: (...next: unknown[]) => prepare(sql, next),
    first: async () => sqlite.query(sql).get(...(args as never[])) ?? null,
    all: async () => ({ results: sqlite.query(sql).all(...(args as never[])) }),
    run: async () => ({ meta: { changes: sqlite.query(sql).run(...(args as never[])).changes } }),
  });
  return {
    prepare,
    batch: async (statements: { run: () => Promise<unknown> }[]) => {
      const out = [];
      for (const s of statements) out.push(await s.run());
      return out;
    },
  } as unknown as D1Database;
}

type Sent = { to: string[]; subject: string; html: string; tags: { name: string; value: string }[] };

const env: LeadEnv = {
  RESEND_API_KEY: 'test',
  ADMIN_NOTIFY_EMAIL: 'admin@site.test',
  BUSINESS_POSTAL_ADDRESS: '1 Main St, Edmond, OK 73012',
  PUBLIC_SITE_URL: 'https://findadumpster.net',
};

const realFetch = globalThis.fetch;
let sqlite: Database;
let db: D1Database;
let sent: Sent[];
let emailWorks: boolean;
let refunds: string[];
const stripe = {
  refunds: { create: async (p: { payment_intent: string }) => void refunds.push(p.payment_intent) },
} as unknown as Stripe;

const kinds = () => sent.map((e) => e.tags.find((t) => t.name === 'kind')!.value).sort();
const offers = () =>
  sqlite.query('SELECT * FROM lead_offers ORDER BY operator_id').all() as {
    id: string;
    token: string;
    operator_id: string;
    status: string;
  }[];
const lead = () => sqlite.query('SELECT * FROM leads').get() as Record<string, unknown>;

const submit = (over: Record<string, unknown> = {}, ip = '1.1.1.1') =>
  submitLead(
    db,
    env,
    leadInputSchema.parse({
      cityId: 'okc',
      name: 'Pat Doe',
      email: 'pat@gmail.com',
      phone: '4052349876',
      zip: '73101',
      size: '20',
      notes: 'Gate code 4321',
      consent: true,
      ...over,
    }),
    ip,
  );

const paid = (offerId: string, pi: string, over: Record<string, unknown> = {}) =>
  ({
    id: `cs_${pi}`,
    payment_status: 'paid',
    payment_intent: pi,
    metadata: { kind: CHECKOUT_KIND, offerId },
    customer_details: { email: 'owner@haul.test' },
    ...over,
  }) as unknown as Stripe.Checkout.Session;

beforeEach(() => {
  sqlite = new Database(':memory:');
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()) {
    sqlite.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));
  }
  sqlite.exec(`DELETE FROM operators; DELETE FROM cities;
    INSERT INTO cities (id, name, state, slug, state_slug, lat, lng) VALUES
      ('okc', 'Oklahoma City', 'OK', 'oklahoma-city', 'ok', 35.47, -97.52),
      ('nyc', 'New York', 'NY', 'new-york', 'ny', 40.7, -74);
    INSERT INTO operators (id, name, slug, email, is_published, verification_status, hq_lat, hq_lng, is_broker, lead_emails_opt_out) VALUES
      ('a', 'Alpha Bins', 'alpha', 'a@haul.test', 1, 'verified', 35.47, -97.52, 0, 0),
      ('b', 'Beta Bins', 'beta', 'b@haul.test', 1, 'verified', 35.47, -97.52, 0, 0),
      ('near', 'Near Bins', 'near', 'near@haul.test', 1, 'verified', 35.6, -97.5, 0, 0),
      ('broker', 'Broker', 'broker', 'broker@haul.test', 1, 'verified', 35.47, -97.52, 1, 0),
      ('out', 'Opted Out', 'out', 'out@haul.test', 1, 'verified', 35.47, -97.52, 0, 1),
      ('mute', 'No Email', 'mute', NULL, 1, 'verified', 35.47, -97.52, 0, 0);
    INSERT INTO operator_service_areas (id, operator_id, city_id) VALUES
      ('1', 'a', 'okc'), ('2', 'b', 'okc'), ('3', 'broker', 'okc'), ('4', 'out', 'okc'), ('5', 'mute', 'okc');`);
  db = fakeD1(sqlite);
  sent = [];
  refunds = [];
  emailWorks = true;
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    if (!emailWorks) return new Response('down', { status: 500 });
    sent.push(JSON.parse(init.body as string));
    return Response.json({ id: 'email' });
  }) as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('a request goes to reachable haulers in the city, without the contact details', async () => {
  expect(await submit()).toMatchObject({ status: 'created', offered: 2 });
  expect(offers().map((o) => o.operator_id)).toEqual(['a', 'b']);
  expect(lead().status).toBe('offered');
  expect(kinds()).toEqual(['lead_admin', 'lead_confirm', 'lead_offer', 'lead_offer']);

  for (const e of sent.filter((s) => s.to[0].endsWith('@haul.test'))) {
    const body = `${e.subject} ${e.html}`;
    for (const secret of ['Pat', 'pat@gmail.com', '4052349876', '234-9876', '4321']) {
      expect(body).not.toContain(secret);
    }
    expect(body).toContain('1 Main St');
    expect(body).toContain('Oklahoma City');
  }
  const view = (await getOfferByToken(db, offers()[0].token))!;
  expect(unlockPageData(view, false)).toMatchObject({ state: 'open', contact: null, price: '$25' });
});

test('the first payment wins and gets the contact details; a later one is refunded', async () => {
  await submit();
  const [a, b] = offers();
  sent = [];
  expect(await fulfillUnlock(db, stripe, env, paid(a.id, 'pi_a'))).toBe('unlocked');
  expect(kinds()).toEqual(['lead_matched', 'lead_sold', 'lead_unlocked', 'lead_unlocked']);
  expect(sent.find((e) => e.to[0] === 'a@haul.test')!.html).toContain('pat@gmail.com');
  expect(lead()).toMatchObject({ status: 'unlocked', operator_id: 'a', unlock_method: 'paid', price_cents: 2500 });
  expect(unlockPageData((await getOfferByToken(db, a.token))!, true).contact?.phone).toBe('4052349876');
  expect(unlockPageData((await getOfferByToken(db, b.token))!, false)).toMatchObject({ state: 'taken', contact: null });

  // Stripe repeats webhooks, and the return page calls this too.
  sent = [];
  expect(await fulfillUnlock(db, stripe, env, paid(a.id, 'pi_a'))).toBe('already');
  expect(sent).toHaveLength(0);

  expect(await fulfillUnlock(db, stripe, env, paid(b.id, 'pi_b'))).toBe('refunded');
  expect(await fulfillUnlock(db, stripe, env, paid(b.id, 'pi_b'))).toBe('already');
  expect(refunds).toEqual(['pi_b']);
  expect(kinds()).toEqual(['lead_refund']);
  expect(unlockPageData((await getOfferByToken(db, b.token))!, true)).toMatchObject({ state: 'refunded', contact: null });
});

test('paying twice for the same lead refunds only the extra payment', async () => {
  await submit();
  const [a] = offers();
  await fulfillUnlock(db, stripe, env, paid(a.id, 'pi_1'));
  expect(await fulfillUnlock(db, stripe, env, paid(a.id, 'pi_2'))).toBe('refunded');
  expect(refunds).toEqual(['pi_2']);
  expect(unlockPageData((await getOfferByToken(db, a.token))!, false).state).toBe('yours');
});

test('unpaid sessions and other sites on the Stripe account change nothing', async () => {
  await submit();
  const [a] = offers();
  expect(await fulfillUnlock(db, stripe, env, paid(a.id, 'pi', { payment_status: 'unpaid' }))).toBe('pending');
  expect(await fulfillUnlock(db, stripe, env, paid(a.id, 'pi', { metadata: { kind: 'lead_unlock', offerId: a.id } }))).toBe('ignored');
  expect(await fulfillUnlock(db, stripe, env, paid('nope', 'pi'))).toBe('ignored');
  expect(lead().status).toBe('offered');
});

test('repeat, spammy and throwaway requests are not offered', async () => {
  await submit();
  expect((await submit()).status).toBe('duplicate');
  for (let i = 0; i < 4; i++) await submit({ email: `x${i}@mailinator.com` });
  expect((await submit({ email: 'new@gmail.com' })).status).toBe('rate-limited');
  expect((await submit({ email: 'new@gmail.com', cityId: 'none' }, '2.2.2.2')).status).toBe('unknown-city');
  expect(offers()).toHaveLength(2);
  expect(sent.some((e) => e.to[0].endsWith('@mailinator.com'))).toBe(false);
});

test('unsold leads widen after a day, then close and tell the visitor', async () => {
  await submit();
  const inHours = (h: number) => new Date(Date.now() + h * 3_600_000);
  sent = [];
  expect(await runLeadJob(db, env, inHours(1))).toEqual({ offered: 0, closed: 0 });
  expect(await runLeadJob(db, env, inHours(25))).toEqual({ offered: 1, closed: 0 });
  expect(offers().map((o) => o.operator_id)).toEqual(['a', 'b', 'near']);
  sqlite.exec(`UPDATE leads SET last_offered_at = '${inHours(25).toISOString()}'`);
  expect(await runLeadJob(db, env, inHours(50))).toEqual({ offered: 0, closed: 1 });
  expect(kinds()).toEqual(['lead_no_match', 'lead_offer']);
  // Someone who was already on the payment page gets their money back.
  expect(await fulfillUnlock(db, stripe, env, paid(offers()[0].id, 'pi_late'))).toBe('refunded');
});

test('leads from before this form, and held ones, are never offered', async () => {
  sqlite.exec(`INSERT INTO leads (id, seeker_name, seeker_email, source_city_id, created_at)
    VALUES ('old', 'Old Lead', 'old@gmail.com', 'okc', datetime('now', '-1 day'))`);
  await submit({ email: 'x@mailinator.com' });
  sent = [];
  await runLeadJob(db, env, new Date(Date.now() + 3_600_000));
  expect(offers()).toHaveLength(0);
  expect(sent).toHaveLength(0);
});

test('an offer whose email failed is tried again', async () => {
  emailWorks = false;
  expect(await submit()).toMatchObject({ status: 'created', offered: 0 });
  expect(offers()).toHaveLength(0);
  emailWorks = true;
  expect((await runLeadJob(db, env, new Date(Date.now() + 3_600_000))).offered).toBe(2);
});

test('stopping offers covers every listing on that inbox', async () => {
  sqlite.exec(`UPDATE operators SET email = 'A@haul.test ' WHERE id = 'near'`);
  await submit();
  expect(await optOutByToken(db, offers()[0].token)).toBe(true);
  expect(sqlite.query('SELECT id FROM operators WHERE lead_emails_opt_out = 1 ORDER BY id').all()).toEqual([
    { id: 'a' },
    { id: 'near' },
    { id: 'out' },
  ]);
});

test('the form shows only where someone can buy the lead', async () => {
  expect(await cityHasLeadBuyers(db, env, 'okc')).toBe(true);
  expect(await cityHasLeadBuyers(db, env, 'nyc')).toBe(false);
  expect(await cityHasLeadBuyers(db, { ...env, BUSINESS_POSTAL_ADDRESS: '' }, 'okc')).toBe(false);
  expect(await operatorCanBuyLeads(db, env, 'a')).toBe(true);
  expect(await operatorCanBuyLeads(db, env, 'mute')).toBe(false);
});

test('two submissions at the same moment make one lead', async () => {
  const results = await Promise.all([submit(), submit()]);
  expect(results.map((r) => r.status).sort()).toEqual(['created', 'duplicate']);
  expect(sqlite.query('SELECT COUNT(*) AS n FROM leads').get()).toEqual({ n: 1 });
});

test('an interrupted round does not email a second set of haulers', async () => {
  await submit();
  const before = offers().length;
  sqlite.exec(`UPDATE leads SET offer_rounds = 0, last_offered_at = NULL, status = 'new', created_at = datetime('now', '-1 hour')`);
  sqlite.exec(`INSERT INTO operators (id, name, slug, email, is_published, verification_status, hq_lat, hq_lng) VALUES
    ('x1', 'X1', 'x1', 'x1@haul.test', 1, 'verified', 35.47, -97.52), ('x2', 'X2', 'x2', 'x2@haul.test', 1, 'verified', 35.47, -97.52),
    ('x3', 'X3', 'x3', 'x3@haul.test', 1, 'verified', 35.47, -97.52), ('x4', 'X4', 'x4', 'x4@haul.test', 1, 'verified', 35.47, -97.52);
    INSERT INTO operator_service_areas (id, operator_id, city_id) VALUES
      ('11', 'x1', 'okc'), ('12', 'x2', 'okc'), ('13', 'x3', 'okc'), ('14', 'x4', 'okc')`);
  await runLeadJob(db, env);
  expect(before).toBeGreaterThan(0);
  expect(offers().length).toBe(3);
  expect(lead().status).toBe('offered');
});

test('leads that are waiting do not hold up one that is due', async () => {
  await submit();
  const cols = 'seeker_name, seeker_email, seeker_phone, address_or_zip, mode, source_city_id, consent_at';
  for (let i = 0; i < 30; i++) {
    sqlite.exec(`INSERT INTO leads (id, status, offer_rounds, last_offered_at, created_at, ${cols})
      SELECT 'w${i}', 'offered', 1, '${new Date().toISOString()}', datetime('now', '-3 hours'), ${cols} FROM leads WHERE id NOT LIKE 'w%'`);
  }
  sqlite.exec(`DELETE FROM lead_offers; UPDATE leads SET offer_rounds = 0, last_offered_at = NULL, status = 'new', created_at = datetime('now', '-1 hour') WHERE id NOT LIKE 'w%'`);
  expect((await runLeadJob(db, env)).offered).toBeGreaterThan(0);
});
