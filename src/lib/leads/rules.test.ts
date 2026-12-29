import { describe, expect, test } from 'bun:test';
import {
  holdReasons,
  isOfferToken,
  leadInputSchema,
  newOfferToken,
  nextStep,
  normalizeUsPhone,
  pickOperators,
  type OfferCandidate,
} from './rules';

const valid = {
  cityId: 'city-1',
  name: 'Pat Doe',
  email: 'Pat@Gmail.com',
  phone: '(405) 234-9876',
  zip: '73101',
  size: '20',
  material: 'roofing',
  timeline: 'asap',
  consent: true,
};

const op = (id: string, over: Partial<OfferCandidate> = {}): OfferCandidate => ({
  id,
  slug: id,
  name: id,
  recipient: `${id}@haul.test`,
  verified: false,
  qualityScore: 50,
  servesCity: true,
  lat: null,
  lng: null,
  ...over,
});

const pick = (ops: OfferCandidate[], over: Partial<Parameters<typeof pickOperators>[1]> = {}) =>
  pickOperators(ops, {
    round: 1,
    city: { lat: 35.47, lng: -97.52 },
    requestedOperatorId: null,
    offeredOperators: new Set(),
    offeredInboxes: new Set(),
    offersToday: new Map(),
    ...over,
  }).map((o) => o.id);

describe('lead input', () => {
  test('normalizes email and phone', () => {
    const lead = leadInputSchema.parse(valid);
    expect(lead.email).toBe('pat@gmail.com');
    expect(lead.phone).toBe('4052349876');
  });

  test.each([
    ['no consent', { consent: false }],
    ['short phone', { phone: '555-1234' }],
    ['bad ZIP', { zip: '7310' }],
    ['bad email', { email: 'nope' }],
  ])('rejects %s', (_, over) => {
    expect(leadInputSchema.safeParse({ ...valid, ...over }).success).toBe(false);
  });

  test('drops unknown choices instead of storing them', () => {
    expect(leadInputSchema.parse({ ...valid, size: '99', material: '<b>' })).toMatchObject({
      size: null,
      material: null,
    });
  });

  test('phone numbers nobody can answer are refused', () => {
    for (const p of ['0000000000', '2222222222', '1234567890', '405-555-0123']) {
      expect(normalizeUsPhone(p)).toBeNull();
    }
    expect(normalizeUsPhone('+1 405 234 9876')).toBe('4052349876');
  });

  test('holds throwaway emails', () => {
    expect(holdReasons({ name: 'A B', email: 'a@mailinator.com' })).toHaveLength(1);
    expect(holdReasons({ name: 'A B', email: 'a@gmail.com' })).toHaveLength(0);
    const notes = (text: string) => holdReasons({ name: 'A B', email: 'a@gmail.com', notes: text });
    expect(notes('See https://www.site.org/job')).toHaveLength(0);
    expect(notes('https://a.org and www.b.org')).toHaveLength(1);
  });
});

describe('who gets an offer', () => {
  test('the requested operator goes first, then verified and higher quality', () => {
    const ops = [op('low'), op('good', { verified: true }), op('asked'), op('best', { verified: true, qualityScore: 90 })];
    expect(pick(ops, { requestedOperatorId: 'asked' })).toEqual(['asked', 'best', 'good']);
  });

  test('operators outside the city wait for round 2 and must be within 50 miles', () => {
    const ops = [
      op('near', { servesCity: false, lat: 35.6, lng: -97.5 }),
      op('far', { servesCity: false, lat: 40, lng: -90 }),
      op('unknown', { servesCity: false }),
    ];
    expect(pick(ops)).toEqual([]);
    expect(pick(ops, { round: 2 })).toEqual(['near']);
  });

  test('one offer per inbox, none to inboxes already offered or at the daily cap', () => {
    const ops = [op('a', { recipient: 'chain@haul.test' }), op('b', { recipient: 'chain@haul.test' }), op('c'), op('d')];
    expect(
      pick(ops, {
        offeredInboxes: new Set(['c@haul.test']),
        offersToday: new Map([['d@haul.test', 3]]),
      }),
    ).toEqual(['a']);
  });
});

test('tokens survive a lowercased URL', () => {
  const token = newOfferToken();
  expect(isOfferToken(token)).toBe(true);
  expect(token.toLowerCase()).toBe(token);
  expect(isOfferToken(`${token}x`)).toBe(false);
});

test('unsold leads move on after a day, then close', () => {
  const at = (h: number) => new Date(Date.parse('2026-12-01T00:00:00Z') + h * 3_600_000);
  const last_offered_at = at(0).toISOString();
  expect(nextStep({ offer_rounds: 0, last_offered_at: null }, at(0))).toEqual({ kind: 'offer', round: 1 });
  expect(nextStep({ offer_rounds: 1, last_offered_at }, at(23)).kind).toBe('wait');
  expect(nextStep({ offer_rounds: 1, last_offered_at }, at(24))).toEqual({ kind: 'offer', round: 2 });
  expect(nextStep({ offer_rounds: 2, last_offered_at }, at(24)).kind).toBe('give-up');
});
