/**
 * Lead side effects: rows, emails, Stripe fulfillment and the hourly job. Rules about who and
 * how much live in `rules.ts`. Uses D1 directly so tests can run the real SQL on SQLite.
 */
import type Stripe from 'stripe';
import { leadConfig } from './config';
import {
  adminLeadEmail,
  adminSoldEmail,
  confirmationEmail,
  leadSiteUrl,
  matchedEmail,
  noMatchEmail,
  offerEmail,
  refundEmail,
  sendEmail,
  unlockedEmail,
  type LeadContact,
  type LeadEnv,
} from './email';
import {
  formatUsd,
  holdReasons,
  newOfferToken,
  nextStep,
  pickOperators,
  teaserDetails,
  type LeadInput,
  type OfferCandidate,
} from './rules';

export const HOLD_PREFIX = 'Held:';

/** Marks our Checkout Sessions: other sites share the Stripe account and its webhooks. */
export const CHECKOUT_KIND = 'dumpster_lead_unlock';

export interface LeadRow {
  id: string;
  status: 'new' | 'offered' | 'unlocked' | 'closed' | 'spam' | 'invalid';
  operator_id: string | null;
  requested_operator_id: string | null;
  seeker_name: string;
  seeker_email: string;
  seeker_phone: string;
  project_size: string | null;
  material: string | null;
  address_or_zip: string;
  timeline: string | null;
  notes: string | null;
  created_at: string;
  consent_at: string | null;
  offer_rounds: number;
  last_offered_at: string | null;
  city_name: string;
  city_state: string;
  city_slug: string;
  city_state_slug: string;
  city_lat: number;
  city_lng: number;
}

export interface OfferRow {
  id: string;
  lead_id: string;
  operator_id: string;
  token: string;
  recipient: string;
  price_cents: number;
  round: number;
  status: 'sent' | 'paid' | 'lost' | 'refunded';
}

const LEAD_SQL = `SELECT l.*, c.name AS city_name, c.state AS city_state, c.slug AS city_slug,
  c.state_slug AS city_state_slug, c.lat AS city_lat, c.lng AS city_lng
  FROM leads l JOIN cities c ON c.id = l.source_city_id`;

/** Operators that can be offered a lead: listed, not a broker, reachable, not opted out. */
const OFFERABLE_SQL = `o.is_published = 1 AND o.is_demo = 0 AND o.is_broker = 0
  AND o.lead_emails_opt_out = 0 AND o.verification_status != 'rejected'
  AND COALESCE(NULLIF(TRIM(o.lead_notify_email), ''), NULLIF(TRIM(o.email), '')) IS NOT NULL`;

const SERVES_CITY_SQL = `EXISTS (SELECT 1 FROM operator_service_areas a
  WHERE a.operator_id = o.id AND a.city_id = ?)`;

const SAME_REQUEST_SQL = `SELECT 1 FROM leads WHERE seeker_email = ? AND source_city_id = ?
  AND consent_at IS NOT NULL AND created_at >= datetime('now', ?)`;

const newId = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;
const cityLabel = (lead: LeadRow) => `${lead.city_name}, ${lead.city_state}`;
const where = (lead: LeadRow) => `${cityLabel(lead)} ${lead.address_or_zip}`;
const cityUrl = (env: LeadEnv, lead: LeadRow) =>
  `${leadSiteUrl(env)}/dumpster-rental/${lead.city_state_slug}/${lead.city_slug}`;

const contactOf = (lead: LeadRow): LeadContact => ({
  name: lead.seeker_name,
  email: lead.seeker_email,
  phone: lead.seeker_phone,
  zip: lead.address_or_zip,
  notes: lead.notes,
});

export function canSendOffers(env: LeadEnv): boolean {
  return !!env.BUSINESS_POSTAL_ADDRESS?.trim() && !!env.RESEND_API_KEY;
}

/** Show the form only where at least one operator can receive the request. */
export async function cityHasLeadBuyers(db: D1Database, env: LeadEnv, cityId: string): Promise<boolean> {
  if (!canSendOffers(env)) return false;
  const row = await db
    .prepare(`SELECT 1 AS ok FROM operators o WHERE ${OFFERABLE_SQL} AND ${SERVES_CITY_SQL} LIMIT 1`)
    .bind(cityId)
    .first();
  return row !== null;
}

/** Show the form on an operator's page only when that operator can receive the request. */
export async function operatorCanBuyLeads(db: D1Database, env: LeadEnv, operatorId: string): Promise<boolean> {
  if (!canSendOffers(env)) return false;
  const row = await db
    .prepare(`SELECT 1 AS ok FROM operators o WHERE o.id = ? AND ${OFFERABLE_SQL}`)
    .bind(operatorId)
    .first();
  return row !== null;
}

export async function getLead(db: D1Database, id: string): Promise<LeadRow | null> {
  return db.prepare(`${LEAD_SQL} WHERE l.id = ?`).bind(id).first<LeadRow>();
}

export async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(`${leadConfig.ipHashSalt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export type SubmitResult =
  | { status: 'created'; id: string; offered: number }
  | { status: 'duplicate' | 'rate-limited' | 'unknown-city' };

/** Save a request, offer it to operators, then email the visitor and the admin. */
export async function submitLead(
  db: D1Database,
  env: LeadEnv,
  input: LeadInput,
  ip: string | null,
): Promise<SubmitResult> {
  const city = await db.prepare('SELECT id FROM cities WHERE id = ?').bind(input.cityId).first();
  if (!city) return { status: 'unknown-city' };

  const ipHash = ip ? await hashIp(ip) : null;
  const duplicateWindow = `-${leadConfig.duplicateWindowHours} hours`;
  const recent = await db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM leads WHERE seeker_ip_hash = ? AND created_at >= datetime('now', '-1 hour')) AS by_ip,
         EXISTS (${SAME_REQUEST_SQL}) AS same`,
    )
    .bind(ipHash, input.email, input.cityId, duplicateWindow)
    .first<{ by_ip: number; same: number }>();
  if ((recent?.same ?? 0) > 0) return { status: 'duplicate' };
  if ((recent?.by_ip ?? 0) >= leadConfig.rateLimitPerHour) return { status: 'rate-limited' };

  const requested = input.operatorSlug
    ? await db
        .prepare('SELECT id FROM operators WHERE slug = ? AND is_published = 1')
        .bind(input.operatorSlug)
        .first<{ id: string }>()
    : null;
  const held = holdReasons(input);
  const id = newId('lead');
  // Checked again inside the INSERT: two quick clicks must not create two leads to sell.
  const saved = await db
    .prepare(
      `INSERT INTO leads (id, requested_operator_id, seeker_name, seeker_email, seeker_phone, project_size,
         material, address_or_zip, timeline, notes, mode, source_path, source_city_id, seeker_ip_hash,
         group_id, price_cents, admin_notes, consent_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
       WHERE NOT EXISTS (${SAME_REQUEST_SQL})`,
    )
    .bind(
      id,
      requested?.id ?? null,
      input.name,
      input.email,
      input.phone,
      input.size,
      input.material,
      input.zip,
      input.timeline,
      input.notes || null,
      requested ? 'direct' : 'match',
      input.sourcePath ?? null,
      input.cityId,
      ipHash,
      id,
      leadConfig.priceCents,
      held.length ? `${HOLD_PREFIX} ${held.join('; ')}` : null,
      new Date().toISOString(),
      input.email,
      input.cityId,
      duplicateWindow,
    )
    .run();
  if ((saved.meta.changes ?? 0) === 0) return { status: 'duplicate' };

  // The request is saved: from here on a failure must not tell the visitor to send it again.
  let offered = 0;
  try {
    const lead = (await getLead(db, id))!;
    if (!held.length) offered = await offerLead(db, env, lead, 1);
    const details = teaserDetails(lead);
    await Promise.all([
      held.length
        ? null
        : sendEmail(
            env,
            confirmationEmail({
              to: lead.seeker_email,
              leadId: id,
              name: lead.seeker_name,
              where: cityLabel(lead),
              cityUrl: cityUrl(env, lead),
              offered: offered > 0,
            }),
          ),
      env.ADMIN_NOTIFY_EMAIL
        ? sendEmail(
            env,
            adminLeadEmail({
              to: env.ADMIN_NOTIFY_EMAIL,
              leadId: id,
              where: where(lead),
              outcome: held.length
                ? `not offered to anyone (${held.join('; ')})`
                : `offered to ${offered} hauler${offered === 1 ? '' : 's'}`,
              details,
              contact: contactOf(lead),
            }),
          )
        : null,
    ]);
  } catch (err) {
    console.error('[leads] saved, but offering failed; the hourly job retries', id, err);
  }
  return { status: 'created', id, offered };
}

type CandidateRow = {
  id: string;
  slug: string;
  name: string;
  recipient: string;
  verified: number;
  quality: number;
  serves_city: number;
  lat: number | null;
  lng: number | null;
};

/**
 * Email one round of operators. `sent` includes offers this round already made before an
 * interrupted run. `failed` means operators were found but no email went out.
 */
async function offerRound(
  db: D1Database,
  env: LeadEnv,
  lead: LeadRow,
  round: number,
): Promise<{ sent: number; failed: boolean }> {
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const [candidates, previous, today] = await Promise.all([
    db
      .prepare(
        `SELECT o.id, o.slug, o.name,
           LOWER(TRIM(COALESCE(NULLIF(TRIM(o.lead_notify_email), ''), o.email))) AS recipient,
           o.verification_status = 'verified' AS verified, COALESCE(o.quality_score, 50) AS quality,
           o.hq_lat AS lat, o.hq_lng AS lng,
           EXISTS (SELECT 1 FROM operator_service_areas a JOIN leads l ON l.source_city_id = a.city_id
             WHERE a.operator_id = o.id AND l.id = ?) AS serves_city
         FROM operators o WHERE ${OFFERABLE_SQL}`,
      )
      .bind(lead.id)
      .all<CandidateRow>(),
    db
      .prepare('SELECT operator_id, recipient, round FROM lead_offers WHERE lead_id = ?')
      .bind(lead.id)
      .all<{ operator_id: string; recipient: string; round: number }>(),
    db
      .prepare('SELECT recipient, COUNT(*) AS n FROM lead_offers WHERE sent_at >= ? GROUP BY recipient')
      .bind(dayAgo)
      .all<{ recipient: string; n: number }>(),
  ]);

  const alreadySent = previous.results.filter((r) => r.round === round).length;
  const picks = pickOperators(
    candidates.results.map(
      (c): OfferCandidate => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        recipient: c.recipient,
        verified: c.verified === 1,
        qualityScore: c.quality,
        servesCity: c.serves_city === 1,
        lat: c.lat,
        lng: c.lng,
      }),
    ),
    {
      round,
      city: { lat: lead.city_lat, lng: lead.city_lng },
      requestedOperatorId: lead.requested_operator_id,
      offeredOperators: new Set(previous.results.map((r) => r.operator_id)),
      offeredInboxes: new Set(previous.results.map((r) => r.recipient)),
      offersToday: new Map(today.results.map((r) => [r.recipient, r.n])),
    },
  ).slice(0, Math.max(0, leadConfig.operatorsPerRound - alreadySent));

  const now = new Date().toISOString();
  let sent = alreadySent;
  for (const operator of picks) {
    const token = newOfferToken();
    const inserted = await db
      .prepare(
        `INSERT OR IGNORE INTO lead_offers (id, lead_id, operator_id, token, recipient, price_cents, round, sent_at)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?
         WHERE (SELECT COUNT(*) FROM lead_offers WHERE recipient = ? AND sent_at >= ?) < ?`,
      )
      .bind(
        newId('offer'),
        lead.id,
        operator.id,
        token,
        operator.recipient,
        leadConfig.priceCents,
        round,
        now,
        operator.recipient,
        dayAgo,
        leadConfig.maxOffersPerInboxPerDay,
      )
      .run();
    if ((inserted.meta.changes ?? 0) === 0) continue;

    const ok = await sendEmail(
      env,
      offerEmail(env, {
        to: operator.recipient,
        leadId: lead.id,
        operatorId: operator.id,
        operatorName: operator.name,
        token,
        where: where(lead),
        price: formatUsd(leadConfig.priceCents),
        details: teaserDetails(lead),
        requestedYou: operator.id === lead.requested_operator_id,
      }),
    );
    if (ok) sent += 1;
    // Nobody saw this offer, so leave the operator free to be offered it again.
    else await db.prepare('DELETE FROM lead_offers WHERE token = ?').bind(token).run();
  }

  // Email is down: don't use the round up, so the hourly job tries it again.
  if (picks.length > 0 && sent === 0) return { sent, failed: true };

  await db
    .prepare(
      `UPDATE leads SET offer_rounds = ?, last_offered_at = ?,
         status = CASE WHEN status = 'new' AND ? > 0 THEN 'offered' ELSE status END,
         offered_at = CASE WHEN ? > 0 THEN COALESCE(offered_at, ?) ELSE offered_at END
       WHERE id = ?`,
    )
    .bind(round, now, sent, sent, now, lead.id)
    .run();
  return { sent, failed: false };
}

/**
 * Offer a lead, moving straight to the wider round when one finds nobody. Returns how many
 * operators were emailed. Leads without recorded consent are never offered.
 */
export async function offerLead(
  db: D1Database,
  env: LeadEnv,
  lead: LeadRow,
  fromRound: number,
): Promise<number> {
  if (!canSendOffers(env) || !lead.consent_at) return 0;
  for (let round = fromRound; round <= leadConfig.maxRounds; round++) {
    const { sent, failed } = await offerRound(db, env, lead, round);
    if (sent > 0 || failed) return sent;
  }
  return 0;
}

export interface OfferView {
  offer: OfferRow;
  lead: LeadRow;
  operator: { id: string; name: string; optedOut: boolean };
}

export async function getOfferByToken(db: D1Database, token: string): Promise<OfferView | null> {
  const offer = await db
    .prepare('SELECT * FROM lead_offers WHERE token = ?')
    .bind(token)
    .first<OfferRow>();
  if (!offer) return null;
  const [lead, operator] = await Promise.all([
    getLead(db, offer.lead_id),
    db
      .prepare('SELECT id, name, lead_emails_opt_out FROM operators WHERE id = ?')
      .bind(offer.operator_id)
      .first<{ id: string; name: string; lead_emails_opt_out: number }>(),
  ]);
  if (!lead || !operator) return null;
  return {
    offer,
    lead,
    operator: { id: operator.id, name: operator.name, optedOut: operator.lead_emails_opt_out === 1 },
  };
}

const isForSale = (lead: LeadRow) => lead.status === 'new' || lead.status === 'offered';

export function offerIsOpen(view: OfferView): boolean {
  return view.offer.status === 'sent' && isForSale(view.lead);
}

export type UnlockState = 'open' | 'processing' | 'yours' | 'taken' | 'closed' | 'refunded';

/** What the unlock page may show. Contact details are included only for the operator that paid. */
export function unlockPageData(view: OfferView, returnedFromCheckout: boolean) {
  const { offer, lead, operator } = view;
  const yours = offer.status === 'paid' && lead.operator_id === operator.id;
  const state: UnlockState = yours
    ? 'yours'
    : offer.status === 'refunded'
      ? 'refunded'
      : offerIsOpen(view)
        ? returnedFromCheckout
          ? 'processing'
          : 'open'
        : lead.status === 'unlocked'
          ? 'taken'
          : 'closed';
  return {
    state,
    operatorName: operator.name,
    optedOut: operator.optedOut,
    price: formatUsd(offer.price_cents),
    where: where(lead),
    requestedAt: lead.created_at,
    details: teaserDetails(lead),
    contact: yours ? contactOf(lead) : null,
  };
}

/** Stop offers to the inbox behind this token, for every listing that uses it. */
export async function optOutByToken(db: D1Database, token: string): Promise<boolean> {
  const result = await db
    .prepare(
      `UPDATE operators SET lead_emails_opt_out = 1, updated_at = datetime('now')
       WHERE id = (SELECT operator_id FROM lead_offers WHERE token = ?1)
          OR LOWER(TRIM(COALESCE(NULLIF(TRIM(lead_notify_email), ''), email))) =
             (SELECT recipient FROM lead_offers WHERE token = ?1)`,
    )
    .bind(token)
    .run();
  return (result.meta.changes ?? 0) > 0;
}

/** Start a one-time Stripe payment for an open offer. Returns the URL of the payment page. */
export async function createUnlockCheckout(
  db: D1Database,
  stripe: Stripe,
  origin: string,
  view: OfferView,
): Promise<string | null> {
  const { offer, lead, operator } = view;
  const metadata = {
    kind: CHECKOUT_KIND,
    app: 'findadumpster',
    offerId: offer.id,
    leadId: lead.id,
    operatorId: operator.id,
  };
  const back = `${origin}/unlock/${offer.token}`;
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    client_reference_id: offer.id,
    customer_email: offer.recipient,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: offer.price_cents,
          product_data: {
            name: `Exclusive dumpster rental lead: ${where(lead)}`.slice(0, 250),
            description: 'Customer name, phone and email. Refunded in full if another hauler unlocks it first.',
          },
        },
      },
    ],
    metadata,
    payment_intent_data: { metadata, description: `Find A Dumpster lead ${lead.id}` },
    // A short window keeps two operators from both holding an open checkout for long.
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    success_url: `${back}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: back,
  });
  if (!session.url) return null;
  await db
    .prepare('UPDATE lead_offers SET stripe_session_id = ? WHERE id = ?')
    .bind(session.id, offer.id)
    .run();
  return session.url;
}

/**
 * Finish a paid unlock. The lead goes to the first operator whose payment lands: the
 * conditional UPDATE and its follow-ups run in one D1 batch, so two payments cannot both win.
 * A payment that loses, or arrives after the lead was closed, is refunded. Safe to repeat: both
 * the webhook and the operator's return from Stripe call it.
 */
export async function fulfillUnlock(
  db: D1Database,
  stripe: Stripe,
  env: LeadEnv,
  session: Stripe.Checkout.Session,
): Promise<'unlocked' | 'already' | 'refunded' | 'pending' | 'ignored'> {
  const offerId = session.metadata?.kind === CHECKOUT_KIND ? session.metadata.offerId : null;
  if (!offerId) return 'ignored';
  if (session.payment_status !== 'paid') return 'pending';
  const offer = await db
    .prepare('SELECT * FROM lead_offers WHERE id = ?')
    .bind(offerId)
    .first<OfferRow & { stripe_payment_intent_id: string | null }>();
  if (!offer) return 'ignored';

  const intent = session.payment_intent;
  const pi = typeof intent === 'string' ? intent : (intent?.id ?? null);
  const settled = offer.status === 'paid' || offer.status === 'refunded';
  if (settled && offer.stripe_payment_intent_id === pi) return 'already';

  const now = new Date().toISOString();
  // True only once this very payment has won the lead.
  const won = `EXISTS (SELECT 1 FROM leads WHERE id = ? AND status = 'unlocked' AND stripe_payment_intent_id = ?)`;
  const [claim] = await db.batch([
    db
      .prepare(
        `UPDATE leads SET status = 'unlocked', operator_id = ?, unlock_method = 'paid', unlocked_at = ?,
           price_cents = ?, stripe_checkout_session_id = ?, stripe_payment_intent_id = ?
         WHERE id = ? AND status IN ('new', 'offered')`,
      )
      .bind(offer.operator_id, now, offer.price_cents, session.id, pi, offer.lead_id),
    db
      .prepare(
        `UPDATE lead_offers SET status = 'paid', paid_at = ?, stripe_session_id = ?, stripe_payment_intent_id = ?
         WHERE id = ? AND ${won}`,
      )
      .bind(now, session.id, pi, offer.id, offer.lead_id, pi),
    db
      .prepare(`UPDATE lead_offers SET status = 'lost' WHERE lead_id = ? AND id != ? AND status = 'sent' AND ${won}`)
      .bind(offer.lead_id, offer.id, offer.lead_id, pi),
  ]);

  const lead = await getLead(db, offer.lead_id);
  const operator = await db
    .prepare('SELECT id, name, slug, phone FROM operators WHERE id = ?')
    .bind(offer.operator_id)
    .first<{ id: string; name: string; slug: string; phone: string | null }>();
  const price = formatUsd(offer.price_cents);

  if ((claim?.meta.changes ?? 0) === 0) {
    const current = await db
      .prepare('SELECT stripe_payment_intent_id AS pi FROM leads WHERE id = ?')
      .bind(offer.lead_id)
      .first<{ pi: string | null }>();
    // The webhook and the return page raced with the same payment; the other one finished it.
    if (pi && current?.pi === pi) return 'already';
    if (!pi) {
      console.error('[leads] paid session without a payment intent; refund by hand', session.id);
      return 'ignored';
    }
    await stripe.refunds.create(
      { payment_intent: pi, reason: 'requested_by_customer', metadata: { offerId: offer.id } },
      { idempotencyKey: `dumpster-unlock-refund-${pi}` },
    );
    // Someone who paid twice for their own lead keeps the 'paid' offer; only the extra is refunded.
    const marked = await db
      .prepare(
        `UPDATE lead_offers SET status = 'refunded', stripe_session_id = ?, stripe_payment_intent_id = ?
         WHERE id = ? AND status != 'paid' AND COALESCE(stripe_payment_intent_id, '') != ?`,
      )
      .bind(session.id, pi, offer.id, pi)
      .run();
    if (lead && operator && (marked.meta.changes ?? 0) > 0) {
      await sendEmail(
        env,
        refundEmail({
          to: offer.recipient,
          leadId: lead.id,
          operatorId: operator.id,
          operatorName: operator.name,
          where: where(lead),
          price,
        }),
      );
    }
    return 'refunded';
  }

  if (lead && operator) {
    const recipients = new Set(
      [offer.recipient, session.customer_details?.email?.trim().toLowerCase()].filter(
        (e): e is string => !!e,
      ),
    );
    await Promise.all([
      ...[...recipients].map((to) =>
        sendEmail(
          env,
          unlockedEmail({
            to,
            leadId: lead.id,
            operatorId: operator.id,
            operatorName: operator.name,
            where: where(lead),
            details: teaserDetails(lead),
            contact: contactOf(lead),
          }),
        ),
      ),
      sendEmail(
        env,
        matchedEmail({
          to: lead.seeker_email,
          leadId: lead.id,
          name: lead.seeker_name,
          operatorName: operator.name,
          operatorPhone: operator.phone,
          operatorUrl: `${leadSiteUrl(env)}/operator/${operator.slug}`,
        }),
      ),
      env.ADMIN_NOTIFY_EMAIL
        ? sendEmail(
            env,
            adminSoldEmail({
              to: env.ADMIN_NOTIFY_EMAIL,
              leadId: lead.id,
              where: where(lead),
              operatorName: operator.name,
              price,
            }),
          )
        : null,
    ]);
  }
  return 'unlocked';
}

export interface LeadJobResult {
  offered: number;
  closed: number;
}

/** Hourly: move unsold leads to the next round, or close them and tell the visitor. */
export async function runLeadJob(db: D1Database, env: LeadEnv, now = new Date()): Promise<LeadJobResult> {
  const result: LeadJobResult = { offered: 0, closed: 0 };
  if (!canSendOffers(env)) return result;
  const sqlTime = (ms: number) => new Date(ms).toISOString().replace('T', ' ').slice(0, 19);
  const { results: leads } = await db
    .prepare(
      `${LEAD_SQL} WHERE l.status IN ('new', 'offered') AND l.consent_at IS NOT NULL
         AND COALESCE(l.admin_notes, '') NOT LIKE '${HOLD_PREFIX}%'
         AND l.created_at >= ? AND l.created_at <= ?
         AND (l.offer_rounds = 0 OR l.last_offered_at IS NULL
           OR l.last_offered_at <= CASE WHEN l.offer_rounds < ? THEN ? ELSE ? END)
       ORDER BY l.created_at LIMIT 25`,
    )
    .bind(
      sqlTime(now.getTime() - leadConfig.maxLeadAgeDays * 86_400_000),
      // The form's own request may still be offering a brand-new lead.
      sqlTime(now.getTime() - 5 * 60_000),
      // Only leads that are due (see nextStep), so waiting ones can't fill the batch.
      leadConfig.maxRounds,
      new Date(now.getTime() - leadConfig.hoursBetweenRounds * 3_600_000).toISOString(),
      new Date(now.getTime() - leadConfig.hoursBeforeGivingUp * 3_600_000).toISOString(),
    )
    .all<LeadRow>();

  for (const lead of leads) {
    try {
      const step = nextStep(lead, now);
      if (step.kind === 'offer') {
        result.offered += await offerLead(db, env, lead, step.round);
      } else if (step.kind === 'give-up') {
        const closed = await db
          .prepare(`UPDATE leads SET status = 'closed' WHERE id = ? AND status IN ('new', 'offered')`)
          .bind(lead.id)
          .run();
        if ((closed.meta.changes ?? 0) === 0) continue;
        result.closed += 1;
        await sendEmail(
          env,
          noMatchEmail({
            to: lead.seeker_email,
            leadId: lead.id,
            name: lead.seeker_name,
            where: cityLabel(lead),
            cityUrl: cityUrl(env, lead),
          }),
        );
      }
    } catch (err) {
      console.error('[leads] job failed for', lead.id, err);
    }
  }
  return result;
}
