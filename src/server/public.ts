import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { and, eq, inArray } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { logAudit } from '../lib/admin';
import { loadSession, workos } from '../lib/auth';
import { processNewLead } from '../lib/autopilot';
import { claimProofEmail } from '../lib/autopilot-rules';
import { tanstackCookieJar } from '../lib/cookies';
import { getDb } from '../lib/db';
import { sendClaimDecision } from '../lib/email';
import { formatCurrency } from '../lib/geo';
import { quoteInputSchema } from '../lib/lead-fields';
import { clientIpFromRequest, createHeldLead, siteUrl } from '../lib/leads';
import {
  events,
  operatorMaterials,
  operators,
  operatorSizes,
} from '../lib/schema';
import {
  getAreaPriceAverage,
  getCityWithOperators,
  getOperatorBySlug,
  getPriorityCities,
  getStateDirectory,
  searchOperators,
} from '../lib/search';
import { stateName } from '../lib/states';
import { verifyTurnstile } from '../lib/turnstile';
import { withUtm } from '../lib/utm';

export const getHomeData = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb();
  const priorityCities = await getPriorityCities(db);
  return { cities: priorityCities };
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

    const { operators: results, city } = await searchOperators(db, {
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
        queryJson: JSON.stringify({ q, size, material, count: results.length }),
      });
    } catch {
      /* ignore */
    }

    return { operators: results, city };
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
    return res ?? null;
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

    const [areaAverage, nearbyResult] = await Promise.all([
      !hasPublishedPrice && primaryCity ? getAreaPriceAverage(db, primaryCity.id, op.id) : null,
      primaryCity
        ? searchOperators(db, {
            state: primaryCity.state,
            citySlug: primaryCity.slug,
            verifiedOnly: true,
            excludeBrokers: true,
            sort: 'quality',
          })
        : null,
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
            name: primaryCity.name,
            state: primaryCity.state,
            stateSlug: primaryCity.stateSlug,
            slug: primaryCity.slug,
            stateName: stateName(primaryCity.state),
          }
        : null,
      otherOperators,
      websiteUrl: withUtm(op.website),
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

export const submitQuote = createServerFn({ method: 'POST' })
  .validator(quoteInputSchema)
  .handler(async ({ data: input }) => {
    if (input.companyWebsite && input.companyWebsite.trim() !== '') {
      return { ok: true as const, leadId: 'ignored' };
    }

    const request = getRequest();
    const ip = clientIpFromRequest(request);
    const turnstile = await verifyTurnstile({
      token: input['cf-turnstile-response'],
      ip,
    });
    if (!turnstile.ok) {
      return { ok: false as const, error: turnstile.error };
    }

    const db = getDb();
    const mode = input.mode === 'match' ? 'match' : 'direct';
    const result = await createHeldLead(db, {
      mode,
      operatorId: input.operatorId,
      seekerName: input.seekerName,
      seekerEmail: input.seekerEmail,
      seekerPhone: input.seekerPhone,
      projectSize: input.projectSize,
      material: input.material,
      addressOrZip: input.addressOrZip,
      timeline: input.timeline,
      notes: input.notes,
      preferredContact: input.preferredContact,
      budgetRange: input.budgetRange,
      howFound: input.howFound,
      sourcePath: input.sourcePath,
      sourceCityId: input.sourceCityId,
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      utmCampaign: input.utmCampaign,
      utmContent: input.utmContent,
      utmTerm: input.utmTerm,
      referrer: input.referrer,
      ip,
    });

    if (!result.ok) {
      return { ok: false as const, error: result.error };
    }

    if (!result.duplicate) {
      try {
        await processNewLead(db, result.leadId);
      } catch (err) {
        console.error('[autopilot] processNewLead failed', result.leadId, err);
      }
    }

    return { ok: true as const, leadId: result.leadId };
  });

export const claimListing = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      operatorId: z.string().min(1),
      message: z.string().max(1000).optional(),
    }),
  )
  .handler(async ({ data: input }) => {
    const request = getRequest();
    const auth = await loadSession(tanstackCookieJar(), new URL(request.url));
    const userId = auth?.userId;
    const orgId = auth?.orgId;
    if (!auth || !userId) {
      return { ok: false as const, error: 'Sign in to claim a listing.', reason: 'signin' as const };
    }
    if (!orgId) {
      return {
        ok: false as const,
        error: 'Create or select your company before claiming.',
        reason: 'org' as const,
      };
    }

    const db = getDb();
    const op = await db.query.operators.findFirst({
      where: eq(operators.id, input.operatorId),
    });
    if (!op) return { ok: false as const, error: 'Operator not found.' };
    if (op.claimStatus === 'approved') {
      return { ok: false as const, error: 'This listing is already claimed.' };
    }
    if (op.claimStatus === 'pending') {
      return { ok: false as const, error: 'A claim is already pending review.' };
    }

    const orgBusy = await db.query.operators.findFirst({
      where: and(
        eq(operators.orgId, orgId),
        inArray(operators.claimStatus, ['approved', 'pending']),
      ),
    });
    if (orgBusy) {
      return {
        ok: false as const,
        error:
          orgBusy.claimStatus === 'approved'
            ? 'This organization already owns another listing.'
            : 'This organization already has a claim pending review.',
      };
    }

    let user = auth.user;
    try {
      user = await workos().userManagement.getUser(userId);
    } catch (err) {
      console.warn('[claim] could not load WorkOS user; using session copy', err);
    }
    const verifiedEmails = user.emailVerified ? [user.email] : [];
    const primaryEmail = verifiedEmails[0] ?? null;
    const proofEmail = claimProofEmail(op, verifiedEmails);
    const claimantEmail =
      (proofEmail ?? primaryEmail ?? verifiedEmails[0])?.trim().toLowerCase() || null;

    const now = new Date().toISOString();
    const claimed = await db
      .update(operators)
      .set({
        orgId,
        claimStatus: proofEmail ? 'approved' : 'pending',
        claimRequestedAt: now,
        claimRequestedByUserId: userId,
        claimRequestedByEmail: claimantEmail,
        claimMessage: input.message || null,
        ...(proofEmail ? { leadNotifyEmail: op.leadNotifyEmail || claimantEmail } : {}),
        updatedAt: now,
      })
      .where(
        and(
          eq(operators.id, input.operatorId),
          inArray(operators.claimStatus, ['unclaimed', 'rejected']),
        ),
      )
      .returning({ id: operators.id });

    if (claimed.length === 0) {
      return { ok: false as const, error: 'This listing is not available to claim.' };
    }

    if (proofEmail) {
      await sendClaimDecision({
        operatorName: op.name,
        operatorEmail: claimantEmail || op.email,
        approved: true,
        portalUrl: `${siteUrl()}/portal`,
        refs: { operatorId: op.id },
      });
      await logAudit(db, {
        action: 'claim_auto_approve',
        entityType: 'operator',
        entityId: op.id,
        actor: userId,
        notes: `verified email ${proofEmail}`,
      });
      return { ok: true as const, autoApproved: true };
    }

    return { ok: true as const, autoApproved: false };
  });
