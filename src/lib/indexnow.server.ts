import { env, waitUntil } from 'cloudflare:workers';
import { desc, eq, inArray } from 'drizzle-orm';
import { logAudit } from './admin';
import type { AppDb } from './db';
import {
  buildKeyLocation,
  INDEXNOW_ENDPOINT,
  isLocalOrNonHttpsSite,
  normalizeIndexNowKey,
  normalizeIndexNowUrls,
  submitIndexNow,
  type IndexNowBatchResult,
  type IndexNowSubmitResult,
} from './indexnow';
import { adminAudit, cities, operatorServiceAreas } from './schema';
import { chunkArray } from './search';
import { siteUrl } from './site';

export type IndexNowServerStatus = {
  configured: boolean;
  key: string | null;
  keyLocation: string | null;
  host: string | null;
  siteBaseUrl: string;
  endpoint: string;
  autoPingEnabled: boolean;
  isDevMode: boolean;
};

export type IndexNowAuditEntry = {
  id: string;
  action: string;
  trigger: string;
  actor: string | null;
  createdAt: string;
  ok: boolean;
  submittedCount: number;
  urlCount: number;
  statuses: number[];
  sampleUrls: string[];
  detail: string | null;
};

export function getIndexNowKey(): string | null {
  return normalizeIndexNowKey((env as { INDEXNOW_KEY?: string }).INDEXNOW_KEY);
}

export function getIndexNowServerStatus(): IndexNowServerStatus {
  const siteBaseUrl = siteUrl();
  const key = getIndexNowKey();
  const isDevMode = Boolean(import.meta.env.DEV);
  let host: string | null = null;
  try {
    host = new URL(siteBaseUrl).host;
  } catch {
    host = null;
  }
  const keyLocation = key && host ? buildKeyLocation(siteBaseUrl, key) : null;
  const autoPingEnabled = Boolean(key && host && !isDevMode && !isLocalOrNonHttpsSite(siteBaseUrl));

  return {
    configured: Boolean(key),
    key,
    keyLocation,
    host,
    siteBaseUrl,
    endpoint: INDEXNOW_ENDPOINT,
    autoPingEnabled,
    isDevMode,
  };
}

/**
 * Resolve city and state landing paths for a list of city IDs (chunked safely for D1's bind limit).
 */
export async function collectCityAndStatePaths(
  db: AppDb,
  cityIds: readonly string[],
): Promise<string[]> {
  const uniqueIds = [...new Set(cityIds.filter(Boolean))];
  if (uniqueIds.length === 0) return [];

  const paths = new Set<string>();
  for (const batch of chunkArray(uniqueIds, 50)) {
    const rows = await db
      .select({ slug: cities.slug, stateSlug: cities.stateSlug })
      .from(cities)
      .where(inArray(cities.id, batch));
    for (const row of rows) {
      paths.add(`/dumpster-rental/${row.stateSlug}/${row.slug}`);
      paths.add(`/dumpster-rental/${row.stateSlug}`);
    }
  }
  if (paths.size > 0) paths.add('/');
  return [...paths];
}

/** Look up all city IDs currently linked to an operator. */
export async function getOperatorCityIds(db: AppDb, operatorId: string): Promise<string[]> {
  const rows = await db
    .select({ cityId: operatorServiceAreas.cityId })
    .from(operatorServiceAreas)
    .where(eq(operatorServiceAreas.operatorId, operatorId));
  return rows.map((r) => r.cityId).filter((id): id is string => Boolean(id));
}

/**
 * Collect public URLs affected by an operator mutation (profile, served cities, states, and home).
 */
export async function collectOperatorImpactPaths(
  db: AppDb,
  opts: {
    slugs: ReadonlyArray<string | null | undefined>;
    cityIds: readonly string[];
  },
): Promise<string[]> {
  const paths = new Set<string>();
  for (const slug of opts.slugs) {
    if (slug?.trim()) paths.add(`/operator/${slug.trim()}`);
  }
  const cityPaths = await collectCityAndStatePaths(db, opts.cityIds);
  for (const p of cityPaths) paths.add(p);
  if (paths.size > 0) paths.add('/');
  return [...paths];
}

type StoredAuditNotes = {
  trigger?: string;
  ok?: boolean;
  submittedCount?: number;
  urlCount?: number;
  statuses?: number[];
  sampleUrls?: string[];
  detail?: string | null;
};

function summarizeBatches(batches: IndexNowBatchResult[], skippedReason?: string): string | null {
  if (skippedReason) return skippedReason;
  if (batches.length === 0) return null;
  return batches
    .map((b) => `HTTP ${b.status} (${b.label}, ${b.urlCount} URL${b.urlCount === 1 ? '' : 's'})`)
    .join('; ');
}

/**
 * Submit URLs to IndexNow and record the outcome in `admin_audit`.
 */
export async function submitAndLogIndexNow(
  db: AppDb,
  urls: readonly string[],
  opts: {
    trigger: string;
    actor?: string | null;
    allowDev?: boolean;
    timeoutMs?: number;
  },
): Promise<IndexNowSubmitResult> {
  const siteBaseUrl = siteUrl();
  const key = getIndexNowKey();
  const isDevMode = Boolean(import.meta.env.DEV);

  if (!opts.allowDev && (isDevMode || isLocalOrNonHttpsSite(siteBaseUrl))) {
    return {
      ok: false,
      host: null,
      keyLocation: key ? buildKeyLocation(siteBaseUrl, key) : null,
      endpoint: INDEXNOW_ENDPOINT,
      submittedCount: 0,
      urls: [],
      batches: [],
      skippedReason: isDevMode
        ? 'Skipped automatic IndexNow ping in local dev mode.'
        : `Skipped non-production origin (${siteBaseUrl}).`,
    };
  }

  const normalized = normalizeIndexNowUrls(siteBaseUrl, urls);
  const result = await submitIndexNow({
    siteBaseUrl,
    key,
    urls: normalized,
    timeoutMs: opts.timeoutMs ?? 8_000,
  });

  if (result.batches.length > 0 || !result.ok) {
    const notes: StoredAuditNotes = {
      trigger: opts.trigger,
      ok: result.ok,
      submittedCount: result.submittedCount,
      urlCount: result.urls.length,
      statuses: result.batches.map((b) => b.status),
      sampleUrls: result.urls.slice(0, 5),
      detail: summarizeBatches(result.batches, result.skippedReason),
    };
    try {
      await logAudit(db, {
        action: result.ok ? 'submit' : 'submit_failed',
        entityType: 'indexnow',
        entityId: opts.trigger,
        actor: opts.actor ?? null,
        notes: JSON.stringify(notes),
      });
    } catch {
      /* never fail caller on audit logging error */
    }
  }

  return result;
}

/**
 * Schedule a non-blocking IndexNow notification after an admin mutation.
 * Uses Cloudflare `waitUntil` so the ping finishes cleanly after the response returns.
 */
export function queueIndexNowAutoPing(
  db: AppDb,
  urls: readonly string[],
  opts: { trigger: string; actor?: string | null },
): void {
  const status = getIndexNowServerStatus();
  if (!status.autoPingEnabled || urls.length === 0) return;

  const work = submitAndLogIndexNow(db, urls, {
    trigger: opts.trigger,
    actor: opts.actor ?? null,
    timeoutMs: 6_000,
  }).catch(() => undefined);

  try {
    waitUntil(work);
  } catch {
    void work;
  }
}

export async function getRecentIndexNowLogs(
  db: AppDb,
  limit = 25,
): Promise<IndexNowAuditEntry[]> {
  const rows = await db
    .select()
    .from(adminAudit)
    .where(eq(adminAudit.entityType, 'indexnow'))
    .orderBy(desc(adminAudit.createdAt))
    .limit(limit);

  return rows.map((row) => {
    let parsed: StoredAuditNotes = {};
    if (row.notes) {
      try {
        const v = JSON.parse(row.notes);
        if (typeof v === 'object' && v !== null) parsed = v as StoredAuditNotes;
      } catch {
        parsed = { detail: row.notes };
      }
    }
    return {
      id: row.id,
      action: row.action,
      trigger: parsed.trigger ?? row.entityId ?? 'manual',
      actor: row.actor,
      createdAt: row.createdAt,
      ok: parsed.ok ?? row.action === 'submit',
      submittedCount: parsed.submittedCount ?? 0,
      urlCount: parsed.urlCount ?? 0,
      statuses: Array.isArray(parsed.statuses) ? parsed.statuses : [],
      sampleUrls: Array.isArray(parsed.sampleUrls) ? parsed.sampleUrls : [],
      detail: parsed.detail ?? null,
    };
  });
}
