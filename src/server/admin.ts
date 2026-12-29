import { createServerFn } from '@tanstack/react-start';
import { and, asc, desc, eq, inArray, like, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  createOperator,
  logAudit,
  updateOperator,
  type OperatorFormData,
} from '../lib/admin';
import { getServerPartnerEnvStatus } from '../lib/affiliates.server';
import { VERIFICATION_STATUSES } from '../lib/constants';
import { getDb } from '../lib/db';
import { slugify } from '../lib/geo';
import {
  collectOperatorImpactPaths,
  getIndexNowServerStatus,
  getOperatorCityIds,
  getRecentIndexNowLogs,
  queueIndexNowAutoPing,
  submitAndLogIndexNow,
} from '../lib/indexnow.server';
import {
  cities,
  events,
  operatorMaterials,
  operators,
  operatorServiceAreas,
  operatorSizes,
} from '../lib/schema';
import { adminMiddleware } from './admin-auth';
import { getSitemapEntries } from './sitemap';

export const getAdminSession = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    return { adminEmail: context.adminEmail };
  });

export const getAdminDashboard = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const db = getDb();
    const envStatus = getServerPartnerEnvStatus();
    const [[pending], [verified], [published], [clicks7d], [calls7d], pendingList] =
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
          .from(events)
          .where(
            and(
              eq(events.type, 'affiliate_click'),
              sql`${events.createdAt} >= datetime('now', '-7 days')`,
            ),
          ),
        db
          .select({ c: sql<number>`count(*)` })
          .from(events)
          .where(
            and(
              eq(events.type, 'call_click'),
              sql`${events.createdAt} >= datetime('now', '-7 days')`,
            ),
          ),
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
        clicks7d: clicks7d?.c ?? 0,
        calls7d: calls7d?.c ?? 0,
      },
      pendingList,
      usingFallbackDefaults: envStatus.usingFallbackDefaults,
    };
  });

type ParsedEventMeta = {
  partner?: string | null;
  category?: string | null;
  linkId?: string | null;
  src?: string | null;
  city?: string | null;
  state?: string | null;
  size?: string | null;
  slug?: string | null;
  configured?: boolean;
  sourceBucket?: 'paid' | 'organic' | null;
  paidCampaign?: string | null;
  msclkid?: string | null;
};

function safeParseEventMeta(raw: string | null): ParsedEventMeta {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw);
    return typeof v === 'object' && v !== null ? (v as ParsedEventMeta) : {};
  } catch {
    return {};
  }
}

export const getAdminMonetization = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const db = getDb();
    const envStatus = getServerPartnerEnvStatus();

    const countByWindow = async (type: 'affiliate_click' | 'call_click', modifier: string) => {
      const [row] = await db
        .select({ c: sql<number>`count(*)` })
        .from(events)
        .where(
          and(
            eq(events.type, type),
            sql`${events.createdAt} >= datetime('now', ${modifier})`,
          ),
        );
      return row?.c ?? 0;
    };

    const countPaidWindow = async (type: 'affiliate_click' | 'call_click', modifier: string) => {
      const [row] = await db
        .select({ c: sql<number>`count(*)` })
        .from(events)
        .where(
          and(
            eq(events.type, type),
            sql`${events.createdAt} >= datetime('now', ${modifier})`,
            sql`json_extract(${events.queryJson}, '$.sourceBucket') = 'paid'`,
          ),
        );
      return row?.c ?? 0;
    };

    const [
      clicks24h,
      clicks7d,
      clicks30d,
      calls24h,
      calls7d,
      calls30d,
      paidClicks30d,
      paidCalls30d,
      recentRows,
    ] = await Promise.all([
      countByWindow('affiliate_click', '-1 day'),
      countByWindow('affiliate_click', '-7 days'),
      countByWindow('affiliate_click', '-30 days'),
      countByWindow('call_click', '-1 day'),
      countByWindow('call_click', '-7 days'),
      countByWindow('call_click', '-30 days'),
      countPaidWindow('affiliate_click', '-30 days'),
      countPaidWindow('call_click', '-30 days'),
      db
        .select()
        .from(events)
        .where(inArray(events.type, ['affiliate_click', 'call_click']))
        .orderBy(desc(events.createdAt))
        .limit(500),
    ]);

    const partnerMap = new Map<string, { partner: string; clicks: number; calls: number }>();
    const categoryMap = new Map<string, { category: string; clicks: number; calls: number }>();
    const placementMap = new Map<string, { src: string; clicks: number; calls: number }>();
    const cityMap = new Map<string, { label: string; clicks: number; calls: number }>();
    const sourceBucketMap = new Map<
      'paid' | 'organic',
      { bucket: 'paid' | 'organic'; clicks: number; calls: number }
    >([
      ['paid', { bucket: 'paid', clicks: 0, calls: 0 }],
      ['organic', { bucket: 'organic', clicks: 0, calls: 0 }],
    ]);

    const recent = recentRows.slice(0, 30).map((row) => {
      const meta = safeParseEventMeta(row.queryJson);
      const sourceBucket: 'paid' | 'organic' =
        meta.sourceBucket === 'paid' || Boolean(meta.paidCampaign) ? 'paid' : 'organic';
      return {
        id: row.id,
        type: row.type,
        path: row.path,
        partner: meta.partner ?? 'unknown',
        category: meta.category ?? null,
        linkId: meta.linkId ?? null,
        src: meta.src ?? 'direct',
        city: meta.city ?? null,
        state: meta.state ?? null,
        size: meta.size ?? null,
        slug: meta.slug ?? null,
        configured: meta.configured ?? null,
        sourceBucket,
        paidCampaign: meta.paidCampaign ?? null,
        createdAt: row.createdAt,
      };
    });

    for (const row of recentRows) {
      const meta = safeParseEventMeta(row.queryJson);
      const isCall = row.type === 'call_click';

      const bucket: 'paid' | 'organic' =
        meta.sourceBucket === 'paid' || Boolean(meta.paidCampaign) ? 'paid' : 'organic';
      const bEntry = sourceBucketMap.get(bucket)!;
      if (isCall) bEntry.calls++;
      else bEntry.clicks++;

      const partnerKey = meta.partner || (isCall ? 'pay_per_call' : 'unknown');
      const pEntry = partnerMap.get(partnerKey) ?? { partner: partnerKey, clicks: 0, calls: 0 };
      if (isCall) pEntry.calls++;
      else pEntry.clicks++;
      partnerMap.set(partnerKey, pEntry);

      if (!isCall && meta.category) {
        const catEntry = categoryMap.get(meta.category) ?? {
          category: meta.category,
          clicks: 0,
          calls: 0,
        };
        catEntry.clicks++;
        categoryMap.set(meta.category, catEntry);
      }

      const srcKey = meta.src || 'unspecified';
      const sEntry = placementMap.get(srcKey) ?? { src: srcKey, clicks: 0, calls: 0 };
      if (isCall) sEntry.calls++;
      else sEntry.clicks++;
      placementMap.set(srcKey, sEntry);

      if (meta.city || meta.state) {
        const label = [meta.city, meta.state].filter(Boolean).join(', ');
        const cEntry = cityMap.get(label) ?? { label, clicks: 0, calls: 0 };
        if (isCall) cEntry.calls++;
        else cEntry.clicks++;
        cityMap.set(label, cEntry);
      }
    }

    const byTotalDesc = <T extends { clicks: number; calls: number }>(a: T, b: T) =>
      b.clicks + b.calls - (a.clicks + a.calls);

    return {
      envStatus,
      summary: {
        clicks24h,
        clicks7d,
        clicks30d,
        calls24h,
        calls7d,
        calls30d,
        paidClicks30d,
        paidCalls30d,
      },
      bySourceBucket: [...sourceBucketMap.values()],
      byPartner: [...partnerMap.values()].sort(byTotalDesc),
      byCategory: [...categoryMap.values()].sort(byTotalDesc),
      byPlacement: [...placementMap.values()].sort(byTotalDesc),
      topCities: [...cityMap.values()].sort(byTotalDesc).slice(0, 15),
      recent,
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

function isPublicOperator(op: {
  isPublished: boolean;
  isDemo: boolean;
  isBroker: boolean;
} | null | undefined): boolean {
  return Boolean(op && op.isPublished && !op.isDemo && !op.isBroker);
}

export const adminCreateOperator = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(operatorFormSchema)
  .handler(async ({ data, context }) => {
    if (!data.name.trim()) {
      return { ok: false as const, error: 'Name is required' };
    }
    try {
      const db = getDb();
      const id = await createOperator(db, data as OperatorFormData, context.adminEmail);
      const created = await db.query.operators.findFirst({ where: eq(operators.id, id) });
      if (isPublicOperator(created)) {
        const paths = await collectOperatorImpactPaths(db, {
          slugs: [created?.slug],
          cityIds: data.cityIds ?? [],
        });
        queueIndexNowAutoPing(db, paths, {
          trigger: 'operator:create',
          actor: context.adminEmail,
        });
      }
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
    const [before, beforeCityIds] = await Promise.all([
      db.query.operators.findFirst({ where: eq(operators.id, payload.id) }),
      getOperatorCityIds(db, payload.id),
    ]);

    if (payload.intent === 'delete') {
      await db.delete(operators).where(eq(operators.id, payload.id));
      await logAudit(db, {
        action: 'delete',
        entityType: 'operator',
        entityId: payload.id,
        actor,
      });
      if (isPublicOperator(before)) {
        const paths = await collectOperatorImpactPaths(db, {
          slugs: [before?.slug],
          cityIds: beforeCityIds,
        });
        queueIndexNowAutoPing(db, paths, { trigger: 'operator:delete', actor });
      }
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
      const becamePublic = status === 'verified' && before && !before.isDemo && !before.isBroker;
      if (becamePublic || isPublicOperator(before)) {
        const paths = await collectOperatorImpactPaths(db, {
          slugs: [before?.slug],
          cityIds: beforeCityIds,
        });
        queueIndexNowAutoPing(db, paths, { trigger: `operator:${payload.intent}`, actor });
      }
      return { ok: true as const, deleted: false };
    }

    try {
      await updateOperator(db, payload.id, payload.data as OperatorFormData, actor);
      const after = await db.query.operators.findFirst({ where: eq(operators.id, payload.id) });
      if (isPublicOperator(before) || isPublicOperator(after)) {
        const paths = await collectOperatorImpactPaths(db, {
          slugs: [before?.slug, after?.slug],
          cityIds: [...beforeCityIds, ...(payload.data.cityIds ?? [])],
        });
        queueIndexNowAutoPing(db, paths, { trigger: 'operator:update', actor });
      }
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
  .handler(async ({ data, context }) => {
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

    const city = await db.query.cities.findFirst({ where: eq(cities.id, data.id) });
    if (city) {
      queueIndexNowAutoPing(
        db,
        [`/dumpster-rental/${city.stateSlug}/${city.slug}`, `/dumpster-rental/${city.stateSlug}`, '/'],
        { trigger: 'city:update', actor: context.adminEmail },
      );
    }

    return { ok: true as const, id: data.id };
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

export const getAdminIndexNow = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const db = getDb();
    const status = getIndexNowServerStatus();
    const [entries, logs] = await Promise.all([
      getSitemapEntries(status.siteBaseUrl),
      getRecentIndexNowLogs(db, 30),
    ]);
    return {
      status,
      sitemapCount: entries.length,
      logs,
    };
  });

export const adminSubmitIndexNow = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(
    z.discriminatedUnion('mode', [
      z.object({
        mode: z.literal('sitemap'),
      }),
      z.object({
        mode: z.literal('urls'),
        rawUrls: z.string().min(1),
      }),
    ]),
  )
  .handler(async ({ data, context }) => {
    const db = getDb();
    const status = getIndexNowServerStatus();

    const targetUrls =
      data.mode === 'sitemap'
        ? (await getSitemapEntries(status.siteBaseUrl)).map((e) => e.loc)
        : data.rawUrls
            .split(/[\r\n,]+/)
            .map((line) => line.trim())
            .filter(Boolean);

    const result = await submitAndLogIndexNow(db, targetUrls, {
      trigger: data.mode === 'sitemap' ? 'admin:sitemap' : 'admin:manual',
      actor: context.adminEmail,
      timeoutMs: 10_000,
    });

    return {
      ok: result.ok,
      submittedCount: result.submittedCount,
      totalNormalized: result.urls.length,
      batches: result.batches,
      skippedReason: result.skippedReason ?? null,
    };
  });

