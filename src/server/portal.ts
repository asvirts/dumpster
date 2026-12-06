import { createServerFn } from '@tanstack/react-start';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  logAudit,
  replaceOperatorMaterials,
  replaceOperatorSizes,
  replaceServiceCityIds,
} from '../lib/admin';
import { DUMPSTER_SIZES, MATERIALS } from '../lib/constants';
import { getDb } from '../lib/db';
import {
  createLeadUnlockCheckout,
  fulfillCheckoutSessionById,
} from '../lib/lead-checkout';
import { leadPriceCents, unlockLeadComplimentary } from '../lib/leads';
import { getOperatorForOrg, getPendingClaimForOrg } from '../lib/portal';
import { cities, leads, operators } from '../lib/schema';
import { sanitizeHttpUrl } from '../lib/urls';
import { getServerClerkAuth } from './portal-auth';

const MATERIAL_IDS = new Set(MATERIALS.map((m) => m.id));

export const getPortalAuth = createServerFn({ method: 'GET' }).handler(async () => {
  return getServerClerkAuth();
});

export const getPortalOverview = createServerFn({ method: 'GET' }).handler(async () => {
  const { userId, orgId } = await getServerClerkAuth();
  if (!userId || !orgId) {
    return { operator: null, pending: null, offered: 0, unlocked: 0 };
  }

  const db = getDb();
  const operator = await getOperatorForOrg(db, orgId);
  const pending = operator ? null : await getPendingClaimForOrg(db, orgId);

  let offered = 0;
  let unlocked = 0;
  if (operator) {
    const [offeredRow] = await db
      .select({ c: sql<number>`count(*)` })
      .from(leads)
      .where(and(eq(leads.operatorId, operator.id), eq(leads.status, 'offered')));
    const [unlockedRow] = await db
      .select({ c: sql<number>`count(*)` })
      .from(leads)
      .where(and(eq(leads.operatorId, operator.id), eq(leads.status, 'unlocked')));
    offered = offeredRow?.c ?? 0;
    unlocked = unlockedRow?.c ?? 0;
  }

  return { operator, pending, offered, unlocked };
});

export const getPortalLeads = createServerFn({ method: 'GET' })
  .validator(z.object({ sessionId: z.string().optional() }))
  .handler(async ({ data }) => {
    const { userId, orgId } = await getServerClerkAuth();
    if (!userId || !orgId) {
      return {
        operator: null,
        rows: [],
        defaultPriceCents: leadPriceCents(),
        fulfillStatus: null as null | 'unlocked' | 'processing' | 'error' | 'clear',
        fulfillError: null as string | null,
      };
    }

    const db = getDb();
    const operator = await getOperatorForOrg(db, orgId);

    let fulfillStatus: null | 'unlocked' | 'processing' | 'error' | 'clear' = null;
    let fulfillError: string | null = null;

    if (data.sessionId && operator) {
      const result = await fulfillCheckoutSessionById(db, data.sessionId, operator.id);
      if (result.ok && result.pending) {
        fulfillStatus = 'processing';
      } else if (result.ok && !result.skipped) {
        fulfillStatus = 'unlocked';
      } else if (!result.ok) {
        fulfillStatus = 'error';
        fulfillError = result.error;
      } else {
        fulfillStatus = 'clear';
      }
    }

    const rows = operator
      ? await db
          .select()
          .from(leads)
          .where(
            and(
              eq(leads.operatorId, operator.id),
              inArray(leads.status, ['offered', 'unlocked', 'closed']),
            ),
          )
          .orderBy(desc(leads.createdAt))
          .limit(100)
      : [];

    return {
      operator,
      rows,
      defaultPriceCents: leadPriceCents(),
      fulfillStatus,
      fulfillError,
    };
  });

export const portalUnlockComplimentary = createServerFn({ method: 'POST' })
  .validator(z.object({ leadId: z.string().min(1) }))
  .handler(async ({ data }) => {
    const { userId, orgId } = await getServerClerkAuth();
    if (!userId || !orgId) {
      return { ok: false as const, error: 'Sign in required.' };
    }

    const db = getDb();
    const operator = await getOperatorForOrg(db, orgId);
    if (!operator) {
      return { ok: false as const, error: 'No approved listing for this org.' };
    }

    const result = await unlockLeadComplimentary(db, {
      leadId: data.leadId,
      operatorId: operator.id,
      actor: userId,
    });
    if (!result.ok) {
      return { ok: false as const, error: result.error };
    }
    return { ok: true as const };
  });

export const portalCreateCheckout = createServerFn({ method: 'POST' })
  .validator(z.object({ leadId: z.string().min(1) }))
  .handler(async ({ data }) => {
    const { userId, orgId } = await getServerClerkAuth();
    if (!userId || !orgId) {
      return { ok: false as const, error: 'Sign in required.' };
    }

    const db = getDb();
    const operator = await getOperatorForOrg(db, orgId);
    if (!operator) {
      return { ok: false as const, error: 'No approved listing for this org.' };
    }

    const lead = await db.query.leads.findFirst({ where: eq(leads.id, data.leadId) });
    if (!lead || lead.operatorId !== operator.id || lead.status !== 'offered') {
      return { ok: false as const, error: 'Lead not available.' };
    }

    try {
      const checkout = await createLeadUnlockCheckout(db, {
        lead,
        operator,
        clerkOrgId: orgId,
      });
      if (!checkout.ok) {
        return { ok: false as const, error: checkout.error };
      }
      return { ok: true as const, url: checkout.url };
    } catch (err) {
      console.error('[portal] checkout', err);
      return { ok: false as const, error: 'Checkout unavailable' };
    }
  });

export const getPortalListing = createServerFn({ method: 'GET' }).handler(async () => {
  const { userId, orgId } = await getServerClerkAuth();
  if (!userId || !orgId) {
    return { operator: null, allCities: [], sizes: [], materials: [], cityIds: [] };
  }

  const db = getDb();
  const operator = await getOperatorForOrg(db, orgId);
  const allCities = await db
    .select()
    .from(cities)
    .orderBy(asc(cities.state), asc(cities.name));

  if (!operator) {
    return { operator: null, allCities, sizes: [], materials: [], cityIds: [] };
  }

  const [sizeRows, matRows, areaRows] = await Promise.all([
    db.query.operatorSizes.findMany({
      where: (t, { eq: e }) => e(t.operatorId, operator.id),
    }),
    db.query.operatorMaterials.findMany({
      where: (t, { eq: e }) => e(t.operatorId, operator.id),
    }),
    db.query.operatorServiceAreas.findMany({
      where: (t, { eq: e }) => e(t.operatorId, operator.id),
    }),
  ]);

  return {
    operator,
    allCities,
    sizes: sizeRows.map((s) => s.yards),
    materials: matRows.map((m) => m.material),
    cityIds: areaRows.map((a) => a.cityId).filter(Boolean) as string[],
  };
});

const portalListingSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().optional(),
  website: z.string().optional(),
  description: z.string().optional(),
  hqCity: z.string().optional(),
  hqState: z.string().max(2).optional(),
  pricingMin: z.number().nullable().optional(),
  pricingMax: z.number().nullable().optional(),
  pricingNotes: z.string().optional(),
  includedTonnage: z.number().nullable().optional(),
  overageRate: z.number().nullable().optional(),
  drivewaySuitable: z.boolean().optional(),
  drivewayNotes: z.string().optional(),
  sameDayCapable: z.boolean().optional(),
  sizes: z.array(z.number()),
  materials: z.array(z.string()),
  cityIds: z.array(z.string()),
});

export const savePortalListing = createServerFn({ method: 'POST' })
  .validator(portalListingSchema)
  .handler(async ({ data }) => {
    const { userId, orgId } = await getServerClerkAuth();
    if (!userId || !orgId) {
      return { ok: false as const, error: 'Sign in required.' };
    }

    const db = getDb();
    const operator = await getOperatorForOrg(db, orgId);
    if (!operator) {
      return { ok: false as const, error: 'No approved listing for this org.' };
    }

    const sizes = data.sizes.filter(
      (n) => Number.isFinite(n) && (DUMPSTER_SIZES as readonly number[]).includes(n),
    );
    const materials = data.materials.filter((m) =>
      MATERIAL_IDS.has(m as (typeof MATERIALS)[number]['id']),
    );
    const now = new Date().toISOString();

    await db
      .update(operators)
      .set({
        name: data.name.trim() || operator.name,
        phone: data.phone?.trim() || null,
        email: data.email?.trim() || null,
        website: sanitizeHttpUrl(data.website) || null,
        description: data.description?.trim() || null,
        hqCity: data.hqCity?.trim() || null,
        hqState: data.hqState?.trim() || null,
        pricingMin: data.pricingMin ?? null,
        pricingMax: data.pricingMax ?? null,
        pricingNotes: data.pricingNotes?.trim() || null,
        includedTonnage: data.includedTonnage ?? null,
        overageRate: data.overageRate ?? null,
        drivewaySuitable: Boolean(data.drivewaySuitable),
        drivewayNotes: data.drivewayNotes?.trim() || null,
        sameDayCapable: Boolean(data.sameDayCapable),
        updatedAt: now,
      })
      .where(eq(operators.id, operator.id));

    await replaceOperatorSizes(db, operator.id, sizes);
    await replaceOperatorMaterials(db, operator.id, materials);
    await replaceServiceCityIds(db, operator.id, data.cityIds);
    await logAudit(db, {
      action: 'portal_listing_update',
      entityType: 'operator',
      entityId: operator.id,
      actor: userId,
    });

    return { ok: true as const };
  });
