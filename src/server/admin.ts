import { createServerFn } from '@tanstack/react-start';
import { and, asc, desc, eq, like, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  createOperator,
  logAudit,
  updateOperator,
  type OperatorFormData,
} from '../lib/admin';
import { queryFilteredLeads } from '../lib/admin-leads';
import { buildDigest, runAutopilot, sendDailyDigest } from '../lib/autopilot';
import {
  EXPAND_AFTER_HOURS,
  EXPIRE_AFTER_DAYS,
  REMINDER_AFTER_HOURS,
} from '../lib/autopilot-rules';
import { LEAD_STATUSES, VERIFICATION_STATUSES } from '../lib/constants';
import { getDb } from '../lib/db';
import { sendClaimDecision, sendReplyAnswer } from '../lib/email';
import { slugify } from '../lib/geo';
import { releaseLeadCheckout } from '../lib/lead-checkout';
import {
  exclusiveLeadPriceCents,
  leadPriceCents,
  resendLeadOffer,
  routeLeadToOperator,
  siteUrl,
} from '../lib/leads';
import { formatUsdFromCents } from '../lib/paid-unlock';
import {
  cities,
  inboundEmails,
  leads,
  operatorMaterials,
  operators,
  operatorServiceAreas,
  operatorSizes,
} from '../lib/schema';
import { adminMiddleware } from './admin-auth';

export const getAdminSession = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    return { adminEmail: context.adminEmail };
  });

export const getAdminDashboard = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const db = getDb();
    const [[pending], [verified], [published], [newLeads], [pendingClaims], pendingList] =
      await Promise.all([
        db
          .select({ c: sql<number>`count(*)` })
          .from(operators)
          .where(eq(operators.verificationStatus, 'pending')),
        db
          .select({ c: sql<number>`count(*)` })
          .from(operators)
          .where(eq(operators.verificationStatus, 'verified')),
        db
          .select({ c: sql<number>`count(*)` })
          .from(operators)
          .where(eq(operators.isPublished, true)),
        db
          .select({ c: sql<number>`count(*)` })
          .from(leads)
          .where(eq(leads.status, 'new')),
        db
          .select({ c: sql<number>`count(*)` })
          .from(operators)
          .where(eq(operators.claimStatus, 'pending')),
        db.query.operators.findMany({
          where: eq(operators.verificationStatus, 'pending'),
          orderBy: (o, { desc: d }) => [d(o.createdAt)],
          limit: 10,
        }),
      ]);

    return {
      counts: {
        pending: pending?.c ?? 0,
        verified: verified?.c ?? 0,
        published: published?.c ?? 0,
        newLeads: newLeads?.c ?? 0,
        pendingClaims: pendingClaims?.c ?? 0,
      },
      pendingList,
    };
  });

export const getAdminOperators = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .validator(z.object({ status: z.string().optional(), q: z.string().optional() }))
  .handler(async ({ data }) => {
    const db = getDb();
    const conditions = [];
    if (
      data.status === 'pending' ||
      data.status === 'verified' ||
      data.status === 'rejected'
    ) {
      conditions.push(eq(operators.verificationStatus, data.status));
    }
    if (data.q?.trim()) {
      const likeQ = `%${data.q.trim()}%`;
      conditions.push(
        or(
          like(operators.name, likeQ),
          like(operators.slug, likeQ),
          like(operators.hqCity, likeQ),
        ),
      );
    }

    const rows = await db
      .select()
      .from(operators)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(operators.updatedAt))
      .limit(200);

    return { rows };
  });

export const getAdminAllCities = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const db = getDb();
    const rows = await db
      .select()
      .from(cities)
      .orderBy(asc(cities.state), asc(cities.name));
    return { cities: rows };
  });

export const getAdminOperatorDetail = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    const db = getDb();
    const op = await db.query.operators.findFirst({
      where: eq(operators.id, data.id),
    });
    if (!op) return null;

    const [sizes, materials, areas, allCities] = await Promise.all([
      db.select().from(operatorSizes).where(eq(operatorSizes.operatorId, data.id)),
      db.select().from(operatorMaterials).where(eq(operatorMaterials.operatorId, data.id)),
      db.select().from(operatorServiceAreas).where(eq(operatorServiceAreas.operatorId, data.id)),
      db.select().from(cities).orderBy(asc(cities.state), asc(cities.name)),
    ]);

    return {
      operator: op,
      sizes: sizes.map((s) => s.yards),
      materials: materials.map((m) => m.material),
      cityIds: areas.map((a) => a.cityId).filter(Boolean) as string[],
      allCities,
    };
  });

const operatorFormSchema = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  website: z.string().optional(),
  description: z.string().optional(),
  hqCity: z.string().optional(),
  hqState: z.string().optional(),
  hqLat: z.number().nullable().optional(),
  hqLng: z.number().nullable().optional(),
  pricingMin: z.number().nullable().optional(),
  pricingMax: z.number().nullable().optional(),
  pricingNotes: z.string().optional(),
  includedTonnage: z.number().nullable().optional(),
  overageRate: z.number().nullable().optional(),
  drivewaySuitable: z.boolean().optional(),
  drivewayNotes: z.string().optional(),
  sameDayCapable: z.boolean().optional(),
  isBroker: z.boolean().optional(),
  verificationStatus: z.enum(VERIFICATION_STATUSES).optional(),
  verificationNotes: z.string().optional(),
  insuranceVerified: z.boolean().optional(),
  licenseNotes: z.string().optional(),
  qualityScore: z.number().nullable().optional(),
  isPublished: z.boolean().optional(),
  sizes: z.array(z.number()).optional(),
  materials: z.array(z.string()).optional(),
  cityIds: z.array(z.string()).optional(),
});

export const adminCreateOperator = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(operatorFormSchema)
  .handler(async ({ data, context }) => {
    if (!data.name.trim()) {
      return { ok: false as const, error: 'Name is required' };
    }
    try {
      const id = await createOperator(getDb(), data as OperatorFormData, context.adminEmail);
      return { ok: true as const, id };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Failed to create operator',
      };
    }
  });

export const adminUpdateOperator = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(
    z.discriminatedUnion('intent', [
      z.object({
        intent: z.literal('save'),
        id: z.string().min(1),
        data: operatorFormSchema,
      }),
      z.object({
        intent: z.literal('verify'),
        id: z.string().min(1),
        quickNotes: z.string().optional(),
      }),
      z.object({
        intent: z.literal('reject'),
        id: z.string().min(1),
      }),
      z.object({
        intent: z.literal('delete'),
        id: z.string().min(1),
      }),
    ]),
  )
  .handler(async ({ data: payload, context }) => {
    const db = getDb();
    const actor = context.adminEmail;

    if (payload.intent === 'delete') {
      await db.delete(operators).where(eq(operators.id, payload.id));
      await logAudit(db, {
        action: 'delete',
        entityType: 'operator',
        entityId: payload.id,
        actor,
      });
      return { ok: true as const, deleted: true };
    }

    if (payload.intent === 'verify' || payload.intent === 'reject') {
      const status = payload.intent === 'verify' ? 'verified' : 'rejected';
      const now = new Date().toISOString();
      await db
        .update(operators)
        .set({
          verificationStatus: status,
          lastVerifiedAt: status === 'verified' ? now : null,
          verifiedBy: actor ?? 'admin',
          isPublished: status === 'verified',
          verificationNotes:
            payload.intent === 'verify' ? payload.quickNotes || null : null,
          updatedAt: now,
        })
        .where(eq(operators.id, payload.id));
      await logAudit(db, {
        action: status,
        entityType: 'operator',
        entityId: payload.id,
        actor,
      });
      return { ok: true as const, deleted: false };
    }

    try {
      await updateOperator(db, payload.id, payload.data as OperatorFormData, actor);
      return { ok: true as const, deleted: false };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Failed to update operator',
      };
    }
  });

export const adminUpdateCity = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(
    z.object({
      id: z.string().min(1),
      localPermitSummary: z.string().optional(),
      typicalPricingNotes: z.string().optional(),
      specialRules: z.string().optional(),
      isPriority: z.boolean(),
    }),
  )
  .handler(async ({ data }) => {
    const db = getDb();
    await db
      .update(cities)
      .set({
        localPermitSummary: data.localPermitSummary?.trim() || null,
        typicalPricingNotes: data.typicalPricingNotes?.trim() || null,
        specialRules: data.specialRules?.trim() || null,
        isPriority: data.isPriority,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(cities.id, data.id));
    return { ok: true as const, id: data.id };
  });

export const getAdminClaims = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const db = getDb();
    const pendingClaims = await db
      .select()
      .from(operators)
      .where(eq(operators.claimStatus, 'pending'))
      .orderBy(desc(operators.claimRequestedAt));
    return { pendingClaims };
  });

export const adminDecideClaim = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(
    z.object({
      id: z.string().min(1),
      intent: z.enum(['approve', 'reject']),
      notes: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = getDb();
    const actor = context.adminEmail;
    const op = await db.query.operators.findFirst({ where: eq(operators.id, data.id) });
    if (!op || op.claimStatus !== 'pending') {
      return { ok: false as const, error: 'Pending claim not found.' };
    }

    const now = new Date().toISOString();
    const notes = data.notes?.trim() || null;

    if (data.intent === 'approve') {
      await db
        .update(operators)
        .set({
          claimStatus: 'approved',
          leadNotifyEmail: op.claimRequestedByEmail || op.leadNotifyEmail,
          updatedAt: now,
        })
        .where(eq(operators.id, data.id));
      await sendClaimDecision({
        operatorName: op.name,
        operatorEmail: op.claimRequestedByEmail || op.email,
        approved: true,
        portalUrl: `${siteUrl()}/portal`,
        refs: { operatorId: op.id },
      });
      await logAudit(db, {
        action: 'claim_approve',
        entityType: 'operator',
        entityId: data.id,
        actor,
        notes: op.orgId ? `org ${op.orgId}` : null,
      });
    } else {
      await db
        .update(operators)
        .set({
          claimStatus: 'rejected',
          claimMessage: notes || op.claimMessage,
          // Free the org slot so they can re-claim later if needed
          orgId: null,
          updatedAt: now,
        })
        .where(eq(operators.id, data.id));
      await sendClaimDecision({
        operatorName: op.name,
        operatorEmail: op.email,
        approved: false,
        portalUrl: `${siteUrl()}/portal`,
        notes,
        refs: { operatorId: op.id },
      });
      await logAudit(db, {
        action: 'claim_reject',
        entityType: 'operator',
        entityId: data.id,
        actor,
        notes,
      });
    }

    return { ok: true as const };
  });

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

export const adminImportCsv = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(z.object({ csvText: z.string() }))
  .handler(async ({ data, context }) => {
    const db = getDb();
    const byteLen = new TextEncoder().encode(data.csvText).byteLength;
    if (byteLen > 1_000_000) {
      return { message: 'CSV too large (max 1MB).', imported: 0, errors: [] as string[] };
    }

    const lines = data.csvText.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      return {
        message: 'CSV needs a header row and at least one data row.',
        imported: 0,
        errors: [] as string[],
      };
    }
    if (lines.length > 501) {
      return {
        message: 'CSV too many rows (max 500 data rows).',
        imported: 0,
        errors: [] as string[],
      };
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
    const idx = (name: string) => headers.indexOf(name);
    let imported = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const get = (name: string) => {
        const j = idx(name);
        return j >= 0 ? (cols[j] ?? '').trim() : '';
      };
      const name = get('name');
      if (!name) {
        errors.push(`Row ${i + 1}: missing name`);
        continue;
      }
      try {
        const cityName = get('city');
        const state = get('state').toUpperCase();
        let cityIds: string[] = [];
        if (cityName && state) {
          const city = await db.query.cities.findFirst({
            where: and(eq(cities.state, state), eq(cities.slug, slugify(cityName))),
          });
          if (city) cityIds = [city.id];
        }
        const sizes = get('sizes')
          .split(/[|;,]/)
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isFinite(n));
        const materials = get('materials')
          .split(/[|;,]/)
          .map((s) => s.trim())
          .filter(Boolean);

        await createOperator(
          db,
          {
            name,
            phone: get('phone') || undefined,
            email: get('email') || undefined,
            website: get('website') || undefined,
            description: get('description') || undefined,
            hqCity: cityName || undefined,
            hqState: state || undefined,
            pricingMin: get('pricing_min') ? Number(get('pricing_min')) : null,
            pricingMax: get('pricing_max') ? Number(get('pricing_max')) : null,
            verificationStatus: 'pending',
            isPublished: false,
            sizes,
            materials,
            cityIds,
          },
          context.adminEmail,
        );
        imported++;
      } catch (e) {
        errors.push(`Row ${i + 1}: ${e instanceof Error ? e.message : 'error'}`);
      }
    }

    return {
      message: `Imported ${imported} operator(s) as pending.`,
      imported,
      errors,
    };
  });

const leadsFilterSchema = z.object({
  status: z.string().optional(),
  mode: z.string().optional(),
  operator: z.string().optional(),
  q: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export const getAdminLeads = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .validator(leadsFilterSchema)
  .handler(async ({ data }) => {
    const db = getDb();
    const [rows, operatorOptions] = await Promise.all([
      queryFilteredLeads(data),
      db
        .select({
          id: operators.id,
          name: operators.name,
          complimentaryLeadsRemaining: operators.complimentaryLeadsRemaining,
          claimStatus: operators.claimStatus,
        })
        .from(operators)
        .orderBy(operators.name)
        .limit(500),
    ]);
    return { rows, operatorOptions };
  });

export const getAdminLeadDetail = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    const db = getDb();
    const lead = await db.query.leads.findFirst({ where: eq(leads.id, data.id) });
    if (!lead) return null;

    const groupId = lead.groupId || lead.id;
    const [assigned, requested, group, operatorOptions] = await Promise.all([
      lead.operatorId
        ? db.query.operators.findFirst({ where: eq(operators.id, lead.operatorId) })
        : Promise.resolve(null),
      lead.requestedOperatorId
        ? db.query.operators.findFirst({ where: eq(operators.id, lead.requestedOperatorId) })
        : Promise.resolve(null),
      db
        .select()
        .from(leads)
        .where(eq(leads.groupId, groupId))
        .orderBy(desc(leads.createdAt)),
      db
        .select({
          id: operators.id,
          name: operators.name,
          complimentaryLeadsRemaining: operators.complimentaryLeadsRemaining,
          claimStatus: operators.claimStatus,
          email: operators.email,
        })
        .from(operators)
        .orderBy(operators.name)
        .limit(500),
    ]);

    return {
      lead,
      assigned: assigned ?? null,
      requested: requested ?? null,
      group,
      operatorOptions,
    };
  });

export const adminLeadAction = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(
    z.object({
      id: z.string().min(1),
      intent: z.enum([
        'close',
        'spam',
        'invalid',
        'pass_complimentary',
        'offer_paid',
        'reassign',
        'status',
        'notes',
        'resend',
      ]),
      operatorId: z.string().optional(),
      status: z.enum(LEAD_STATUSES).optional(),
      adminNotes: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = getDb();
    const actor = context.adminEmail;
    const { id, intent, operatorId } = data;

    if (intent === 'notes') {
      await db
        .update(leads)
        .set({ adminNotes: data.adminNotes?.trim() || null })
        .where(eq(leads.id, id));
      await logAudit(db, { action: 'lead_notes', entityType: 'lead', entityId: id, actor });
      return { ok: true as const, flash: 'Notes saved.' };
    }

    if (intent === 'close') {
      const existing = await db.query.leads.findFirst({ where: eq(leads.id, id) });
      if (existing) await releaseLeadCheckout(db, existing);
      await db.update(leads).set({ status: 'closed' }).where(eq(leads.id, id));
      await logAudit(db, { action: 'lead_close', entityType: 'lead', entityId: id, actor });
      return { ok: true as const, flash: 'Lead closed.' };
    }

    if (intent === 'spam' || intent === 'invalid') {
      const existing = await db.query.leads.findFirst({ where: eq(leads.id, id) });
      if (existing) await releaseLeadCheckout(db, existing);
      await db.update(leads).set({ status: intent }).where(eq(leads.id, id));
      await logAudit(db, { action: `lead_${intent}`, entityType: 'lead', entityId: id, actor });
      return { ok: true as const, flash: `Lead marked ${intent}.` };
    }

    if (intent === 'status' && data.status) {
      const existing = await db.query.leads.findFirst({ where: eq(leads.id, id) });
      if (existing && existing.status === 'offered' && data.status !== 'offered') {
        await releaseLeadCheckout(db, existing);
      }
      await db.update(leads).set({ status: data.status }).where(eq(leads.id, id));
      return { ok: true as const, flash: 'Status updated.' };
    }

    if (intent === 'resend') {
      const result = await resendLeadOffer(db, { leadId: id, actor });
      if (result.ok) return { ok: true as const, flash: 'Offer email resent.' };
      return { ok: false as const, error: result.error };
    }

    if (intent === 'pass_complimentary' && operatorId) {
      const result = await routeLeadToOperator(db, {
        leadId: id,
        operatorId,
        action: 'complimentary',
        actor,
      });
      if (result.ok) {
        return { ok: true as const, flash: 'Lead unlocked complimentary and emailed.' };
      }
      return { ok: false as const, error: result.error };
    }

    if (intent === 'offer_paid' && operatorId) {
      const result = await routeLeadToOperator(db, {
        leadId: id,
        operatorId,
        action: 'offer',
        actor,
      });
      if (result.ok) {
        return {
          ok: true as const,
          flash:
            result.leadId !== id
              ? 'Offered to additional operator.'
              : 'Lead offered (paid unlock).',
        };
      }
      return { ok: false as const, error: result.error };
    }

    if (intent === 'reassign' && operatorId) {
      const existing = await db.query.leads.findFirst({ where: eq(leads.id, id) });
      if (existing && existing.operatorId !== operatorId) {
        await releaseLeadCheckout(db, existing);
      }
      await db
        .update(leads)
        .set({
          operatorId,
          ...(existing && existing.operatorId !== operatorId
            ? { stripeCheckoutSessionId: null }
            : {}),
        })
        .where(eq(leads.id, id));
      await logAudit(db, {
        action: 'lead_reassign',
        entityType: 'lead',
        entityId: id,
        actor,
        notes: `Assigned to ${operatorId}`,
      });
      return { ok: true as const, flash: 'Lead reassigned.' };
    }

    return { ok: false as const, error: 'Invalid lead action.' };
  });

export const getAdminAutopilot = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const db = getDb();
    const digest = await buildDigest(db);
    return {
      exclusivePrice: formatUsdFromCents(exclusiveLeadPriceCents()),
      sharedPrice: formatUsdFromCents(leadPriceCents()),
      reminderAfterHours: REMINDER_AFTER_HOURS,
      expandAfterHours: EXPAND_AFTER_HOURS,
      expireAfterDays: EXPIRE_AFTER_DAYS,
      digest: { subject: digest.subject, text: digest.text },
    };
  });

export const adminRunAutopilot = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const db = getDb();
    const runStats = await runAutopilot(db);
    await logAudit(db, {
      action: 'autopilot_manual_run',
      entityType: 'system',
      actor: context.adminEmail,
      notes: JSON.stringify(runStats),
    });
    return { runStats };
  });

export const adminSendDigest = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const sent = await sendDailyDigest(getDb(), { force: true });
    return { sent };
  });

export const getAdminReplies = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const db = getDb();
    const rows = await db
      .select({
        email: inboundEmails,
        operatorName: operators.name,
        operatorSlug: operators.slug,
      })
      .from(inboundEmails)
      .leftJoin(operators, eq(inboundEmails.operatorId, operators.id))
      .orderBy(desc(inboundEmails.createdAt))
      .limit(100);

    const open = rows
      .filter((r) => !r.email.handledAt)
      .map((r) => ({
        id: r.email.id,
        subject: r.email.subject,
        receivedAt: r.email.createdAt,
        from: r.email.fromHeader || r.email.fromEmail,
        operatorName: r.operatorName,
        operatorSlug: r.operatorSlug,
        replyText: r.email.replyText,
      }));

    const done = rows
      .filter((r) => Boolean(r.email.handledAt))
      .map((r) => ({
        id: r.email.id,
        who: r.operatorName || r.email.fromEmail,
        subject: r.email.subject,
        state: r.email.answeredAt
          ? 'answered'
          : r.email.autoAction
            ? r.email.autoAction
            : 'handled',
      }));

    return { open, done };
  });

export const adminReplyAction = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(
    z.object({
      id: z.string().min(1),
      intent: z.enum(['answer', 'done', 'reopen']),
      text: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = getDb();
    const [row] = await db
      .select()
      .from(inboundEmails)
      .where(eq(inboundEmails.id, data.id))
      .limit(1);
    if (!row) return { ok: false as const, flash: 'Reply not found.' };

    if (data.intent === 'answer') {
      const text = data.text?.trim() ?? '';
      if (!text) return { ok: false as const, flash: 'Write an answer first.' };
      const sent = await sendReplyAnswer({
        to: row.fromEmail,
        subject: row.subject ?? 'Your message',
        text,
        inReplyTo: row.messageId,
        refs: { operatorId: row.operatorId },
      });
      if (!sent) {
        return { ok: false as const, flash: 'Sending failed — check RESEND_API_KEY.' };
      }
      const now = new Date().toISOString();
      await db
        .update(inboundEmails)
        .set({ answeredAt: now, handledAt: now })
        .where(eq(inboundEmails.id, data.id));
      await logAudit(db, {
        action: 'reply_answered',
        entityType: 'inbound_email',
        entityId: data.id,
        actor: context.adminEmail,
        notes: text.slice(0, 500),
      });
      return { ok: true as const, flash: `Answer sent to ${row.fromEmail}.` };
    }

    if (data.intent === 'done') {
      await db
        .update(inboundEmails)
        .set({ handledAt: new Date().toISOString() })
        .where(eq(inboundEmails.id, data.id));
      return { ok: true as const, flash: 'Marked done.' };
    }

    await db
      .update(inboundEmails)
      .set({ handledAt: null })
      .where(eq(inboundEmails.id, data.id));
    return { ok: true as const, flash: 'Reopened.' };
  });
