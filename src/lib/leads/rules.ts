/**
 * Pure rules for the lead system: what a valid request is, who gets offered it, and what an
 * operator sees before paying. Database, email and Stripe side effects live in `store.ts`.
 */
import { z } from 'zod';
import { DUMPSTER_SIZES, MATERIALS } from '../constants';
import { distanceMiles } from '../geo';
import { TIMELINES, leadConfig } from './config';

/** 10-digit US number, or null. Rejects numbers nobody can call back. */
export function normalizeUsPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(national)) return null;
  if (/^(\d)\1{9}$/.test(national) || /^\d{3}55501\d{2}$/.test(national)) return null;
  return national;
}

const optionalId = (ids: readonly string[]) =>
  z
    .string()
    .optional()
    .transform((v) => (v && ids.includes(v) ? v : null));

export const leadInputSchema = z.object({
  cityId: z.string().min(1).max(64),
  operatorSlug: z.string().max(160).optional(),
  name: z.string().trim().min(2, 'Enter your name.').max(80, 'Enter a shorter name.'),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address.')),
  phone: z.string().max(40).transform((value, ctx) => {
    const phone = normalizeUsPhone(value);
    if (!phone) {
      ctx.addIssue({ code: 'custom', message: 'Enter a valid 10-digit US phone number.' });
      return z.NEVER;
    }
    return phone;
  }),
  zip: z.string().trim().regex(/^\d{5}$/, 'Enter a 5-digit ZIP code.'),
  size: optionalId(DUMPSTER_SIZES.map(String)),
  material: optionalId(MATERIALS.map((m) => m.id)),
  timeline: optionalId(TIMELINES.map((t) => t.id)),
  notes: z.string().trim().max(1000, 'Keep the notes under 1,000 characters.').optional(),
  consent: z.literal(true, { error: 'Tick the box so we can share your request.' }),
  sourcePath: z.string().max(300).optional(),
});

export type LeadInput = z.output<typeof leadInputSchema>;

const JUNK_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'mailinator.com',
  'guerrillamail.com',
  'sharklasers.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'tempmail.com',
  'temp-mail.org',
  'dispostable.com',
  'maildrop.cc',
]);

/** Reasons to keep a request back instead of selling it: things a buyer would want refunded. */
export function holdReasons(lead: { name: string; email: string; notes?: string | null }): string[] {
  const reasons: string[] = [];
  if (JUNK_EMAIL_DOMAINS.has(lead.email.split('@')[1] ?? '')) reasons.push('throwaway email address');
  if (/https?:\/\/|www\./i.test(lead.name)) reasons.push('link in the name');
  if (((lead.notes ?? '').match(/(?:https?:\/\/|www\.)\S*/gi)?.length ?? 0) >= 2) {
    reasons.push('several links in the notes');
  }
  return reasons;
}

export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export interface LeadDetail {
  label: string;
  value: string;
}

/**
 * Job details an operator sees before paying. Never the name, phone, email or notes: people
 * put addresses and phone numbers in notes.
 */
export function teaserDetails(lead: {
  project_size: string | null;
  material: string | null;
  timeline: string | null;
}): LeadDetail[] {
  const material = MATERIALS.find((m) => m.id === lead.material)?.label;
  const timeline = TIMELINES.find((t) => t.id === lead.timeline)?.label;
  return [
    { label: 'Size', value: lead.project_size ? `${lead.project_size} yard` : 'Not sure yet' },
    ...(material ? [{ label: 'Debris', value: material }] : []),
    ...(timeline ? [{ label: 'When', value: timeline }] : []),
  ];
}

export interface OfferCandidate {
  id: string;
  slug: string;
  name: string;
  recipient: string;
  verified: boolean;
  qualityScore: number;
  servesCity: boolean;
  lat: number | null;
  lng: number | null;
}

export interface PickOptions {
  round: number;
  city: { lat: number; lng: number };
  requestedOperatorId: string | null;
  offeredOperators: ReadonlySet<string>;
  /** Inboxes already offered this lead: chains list several branches under one address. */
  offeredInboxes: ReadonlySet<string>;
  /** Offers each inbox got in the last 24 hours. */
  offersToday: ReadonlyMap<string, number>;
}

/** Operators to offer a lead to this round, best first, one per inbox. */
export function pickOperators(candidates: readonly OfferCandidate[], opts: PickOptions): OfferCandidate[] {
  const miles = (c: OfferCandidate) =>
    c.lat == null || c.lng == null
      ? Number.POSITIVE_INFINITY
      : distanceMiles(opts.city.lat, opts.city.lng, c.lat, c.lng);
  const rank = (c: OfferCandidate) => (c.id === opts.requestedOperatorId ? 1 : 0);

  const ordered = candidates
    .filter(
      (c) =>
        !opts.offeredOperators.has(c.id) &&
        !opts.offeredInboxes.has(c.recipient) &&
        (opts.offersToday.get(c.recipient) ?? 0) < leadConfig.maxOffersPerInboxPerDay &&
        (c.id === opts.requestedOperatorId ||
          c.servesCity ||
          (opts.round > 1 && miles(c) <= leadConfig.radiusMiles)),
    )
    .sort(
      (a, b) =>
        rank(b) - rank(a) ||
        Number(b.servesCity) - Number(a.servesCity) ||
        Number(b.verified) - Number(a.verified) ||
        b.qualityScore - a.qualityScore ||
        // Two unknown distances would subtract to NaN.
        (miles(a) === miles(b) ? 0 : miles(a) - miles(b)) ||
        a.id.localeCompare(b.id),
    );

  const picks: OfferCandidate[] = [];
  const inboxes = new Set<string>();
  for (const c of ordered) {
    if (inboxes.has(c.recipient)) continue;
    inboxes.add(c.recipient);
    picks.push(c);
    if (picks.length === leadConfig.operatorsPerRound) break;
  }
  return picks;
}

/**
 * Unguessable per-offer token; it is the operator's only credential for the unlock page.
 * Hex, so nothing that lowercases URLs can break a link.
 */
export function newOfferToken(): string {
  return [...crypto.getRandomValues(new Uint8Array(24))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isOfferToken(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{48}$/.test(value);
}

export type NextStep = { kind: 'offer'; round: number } | { kind: 'give-up' } | { kind: 'wait' };

/** What the hourly job should do with an unsold lead. */
export function nextStep(
  lead: { offer_rounds: number; last_offered_at: string | null },
  now: Date,
): NextStep {
  if (lead.offer_rounds === 0 || !lead.last_offered_at) return { kind: 'offer', round: 1 };
  const hours = (now.getTime() - Date.parse(lead.last_offered_at)) / 3_600_000;
  if (lead.offer_rounds < leadConfig.maxRounds) {
    return hours >= leadConfig.hoursBetweenRounds
      ? { kind: 'offer', round: lead.offer_rounds + 1 }
      : { kind: 'wait' };
  }
  return hours >= leadConfig.hoursBeforeGivingUp ? { kind: 'give-up' } : { kind: 'wait' };
}
