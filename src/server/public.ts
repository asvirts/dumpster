import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { inArray } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { getDb } from '../lib/db';
import { quoteInputSchema } from '../lib/lead-fields';
import { clientIpFromRequest, createHeldLead } from '../lib/leads';
import {
  events,
  operatorMaterials,
  operators,
  operatorSizes,
} from '../lib/schema';
import {
  getCityWithOperators,
  getOperatorBySlug,
  getPriorityCities,
  searchOperators,
} from '../lib/search';
import { verifyTurnstile } from '../lib/turnstile';

export const getHomeData = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb();
  const priorityCities = await getPriorityCities(db);
  return { cities: priorityCities };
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

    // Fire-and-forget analytics (best effort)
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
    return op ?? null;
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
    // Silent success for bots that fill the honeypot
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

    const mode = input.mode === 'match' ? 'match' : 'direct';
    const result = await createHeldLead(getDb(), {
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

    return { ok: true as const, leadId: result.leadId };
  });
