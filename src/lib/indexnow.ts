import { absoluteUrl } from './sitemap';

/** Central IndexNow router endpoint — automatically fans out to Bing, Yandex, Seznam, Naver, Yep, etc. */
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

/** Protocol limit per POST /indexnow request. */
export const INDEXNOW_MAX_URLS_PER_BATCH = 10_000;

/** Protocol schema: 8–128 ASCII letters, digits, or dashes. */
export const INDEXNOW_KEY_RE = /^[a-zA-Z0-9-]{8,128}$/;

/** Non-indexable or robots-disallowed path prefixes that must never be submitted to IndexNow. */
const DISALLOWED_EXACT_PATHS = new Set([
  '/admin',
  '/api',
  '/go',
  '/compare',
  '/search',
  '/robots.txt',
  '/sitemap.xml',
]);

const DISALLOWED_PREFIXES = ['/admin/', '/api/', '/go/', '/compare/', '/search/', '/_serverFn'];

export type IndexNowPayload = {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
};

export type IndexNowStatusDescription = {
  ok: boolean;
  label: string;
  detail: string;
};

export type IndexNowBatchResult = {
  status: number;
  ok: boolean;
  label: string;
  detail: string;
  urlCount: number;
  responseText?: string;
};

export type IndexNowSubmitResult = {
  ok: boolean;
  host: string | null;
  keyLocation: string | null;
  endpoint: string;
  submittedCount: number;
  urls: string[];
  batches: IndexNowBatchResult[];
  skippedReason?: string;
};

export function isValidIndexNowKey(key: string | null | undefined): key is string {
  if (!key) return false;
  return INDEXNOW_KEY_RE.test(key.trim());
}

export function normalizeIndexNowKey(key: string | null | undefined): string | null {
  if (!key) return null;
  const trimmed = key.trim();
  return INDEXNOW_KEY_RE.test(trimmed) ? trimmed : null;
}

export function isLocalOrNonHttpsSite(siteBaseUrl: string): boolean {
  try {
    const parsed = new URL(siteBaseUrl);
    if (parsed.protocol !== 'https:') return true;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      host.endsWith('.localhost')
    );
  } catch {
    return true;
  }
}

export function buildKeyLocation(siteBaseUrl: string, key: string): string {
  const cleanKey = key.trim();
  return `${siteBaseUrl.replace(/\/$/, '')}/${cleanKey}.txt`;
}

export function isIndexablePath(pathname: string): boolean {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const lower = normalized.toLowerCase();
  if (DISALLOWED_EXACT_PATHS.has(lower)) return false;
  if (DISALLOWED_PREFIXES.some((prefix) => lower.startsWith(prefix.toLowerCase()))) return false;
  if (lower.endsWith('.txt') || lower.endsWith('.xml')) return false;
  return true;
}

/**
 * Resolve relative paths or full URLs against `siteBaseUrl`, keeping only canonical,
 * indexable, same-host, query-free URLs, deduplicated in insertion order.
 */
export function normalizeIndexNowUrls(
  siteBaseUrl: string,
  urls: readonly string[],
): string[] {
  let base: URL;
  try {
    base = new URL(siteBaseUrl);
  } catch {
    return [];
  }

  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of urls) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    let parsed: URL;
    try {
      parsed = trimmed.startsWith('/')
        ? new URL(absoluteUrl(base.origin, trimmed))
        : new URL(trimmed);
    } catch {
      continue;
    }

    if (parsed.protocol !== base.protocol || parsed.host !== base.host) continue;
    if (parsed.search) continue;

    const cleanPath =
      parsed.pathname === '/' ? '/' : parsed.pathname.replace(/\/+$/, '') || '/';
    if (!isIndexablePath(cleanPath)) continue;

    const canonical = `${base.origin}${cleanPath}`;
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    out.push(canonical);
  }

  return out;
}

export function chunkIndexNowUrls(
  urls: readonly string[],
  batchSize = INDEXNOW_MAX_URLS_PER_BATCH,
): string[][] {
  const safeSize = Math.max(1, Math.min(batchSize, INDEXNOW_MAX_URLS_PER_BATCH));
  const chunks: string[][] = [];
  for (let i = 0; i < urls.length; i += safeSize) {
    chunks.push(urls.slice(i, i + safeSize));
  }
  return chunks;
}

export function buildIndexNowPayload(opts: {
  siteBaseUrl: string;
  key: string;
  urls: readonly string[];
  keyLocation?: string;
}): IndexNowPayload {
  const base = new URL(opts.siteBaseUrl);
  const key = opts.key.trim();
  return {
    host: base.host,
    key,
    keyLocation: opts.keyLocation ?? buildKeyLocation(base.origin, key),
    urlList: [...opts.urls],
  };
}

export function describeIndexNowStatus(status: number): IndexNowStatusDescription {
  switch (status) {
    case 200:
      return {
        ok: true,
        label: 'Submitted',
        detail: 'URLs received and verification key validated.',
      };
    case 202:
      return {
        ok: true,
        label: 'Accepted (verifying key)',
        detail: 'URLs accepted; search engine key validation is in progress.',
      };
    case 400:
      return {
        ok: false,
        label: 'Bad request',
        detail: 'Invalid request format or malformed payload.',
      };
    case 403:
      return {
        ok: false,
        label: 'Key verification failed',
        detail: 'Verification key file was not found, redirected, or did not match the key.',
      };
    case 422:
      return {
        ok: false,
        label: 'Unprocessable URLs',
        detail: 'Submitted URLs did not match the host or key schema.',
      };
    case 429:
      return {
        ok: false,
        label: 'Rate limited',
        detail: 'Too many requests sent to IndexNow; back off and retry later.',
      };
    default:
      if (status >= 200 && status < 300) {
        return { ok: true, label: `HTTP ${status}`, detail: 'Submission accepted.' };
      }
      if (status === 0) {
        return { ok: false, label: 'Network error', detail: 'Request failed or timed out.' };
      }
      return {
        ok: false,
        label: `HTTP ${status}`,
        detail: `Unexpected response status ${status} from IndexNow endpoint.`,
      };
  }
}

/**
 * Serve `/<INDEXNOW_KEY>.txt` from the Worker when a request isn't already handled by static
 * assets (for example, if `INDEXNOW_KEY` is rotated via Cloudflare Workers env vars).
 */
export function matchIndexNowKeyFileRequest(
  request: Request,
  configuredKey: string | null | undefined,
): Response | null {
  const key = normalizeIndexNowKey(configuredKey);
  if (!key) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;

  let pathname: string;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return null;
  }

  if (pathname !== `/${key}.txt`) return null;

  return new Response(request.method === 'HEAD' ? null : key, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function unescapeXml(value: string): string {
  return value
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

/** Extract page `<loc>` URLs from a urlset XML document, ignoring `<image:loc>` tags. */
export function extractSitemapUrls(xml: string): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const re = /<loc>\s*([^<\s][^<]*?)\s*<\/loc>/gi;
  for (const match of xml.matchAll(re)) {
    const loc = unescapeXml(match[1].trim());
    if (!loc || seen.has(loc)) continue;
    seen.add(loc);
    urls.push(loc);
  }
  return urls;
}

/**
 * Submit one or more canonical URLs (or relative paths) to IndexNow in batches of up to 10,000.
 * Never throws on HTTP or network errors — returns structured per-batch diagnostics.
 */
export async function submitIndexNow(opts: {
  siteBaseUrl: string;
  key: string | null | undefined;
  urls: readonly string[];
  endpoint?: string;
  keyLocation?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  batchSize?: number;
  allowLocalhost?: boolean;
}): Promise<IndexNowSubmitResult> {
  const endpoint = opts.endpoint ?? INDEXNOW_ENDPOINT;
  const key = normalizeIndexNowKey(opts.key);

  if (!key) {
    return {
      ok: false,
      host: null,
      keyLocation: null,
      endpoint,
      submittedCount: 0,
      urls: [],
      batches: [],
      skippedReason: 'INDEXNOW_KEY is missing or invalid (must be 8-128 [a-zA-Z0-9-] chars).',
    };
  }

  let base: URL;
  try {
    base = new URL(opts.siteBaseUrl);
  } catch {
    return {
      ok: false,
      host: null,
      keyLocation: null,
      endpoint,
      submittedCount: 0,
      urls: [],
      batches: [],
      skippedReason: `Invalid siteBaseUrl: ${opts.siteBaseUrl}`,
    };
  }

  const keyLocation = opts.keyLocation ?? buildKeyLocation(base.origin, key);

  if (!opts.allowLocalhost && isLocalOrNonHttpsSite(base.origin)) {
    return {
      ok: false,
      host: base.host,
      keyLocation,
      endpoint,
      submittedCount: 0,
      urls: [],
      batches: [],
      skippedReason: `Skipped non-production origin (${base.origin}).`,
    };
  }

  const urls = normalizeIndexNowUrls(base.origin, opts.urls);
  if (urls.length === 0) {
    return {
      ok: true,
      host: base.host,
      keyLocation,
      endpoint,
      submittedCount: 0,
      urls: [],
      batches: [],
      skippedReason: 'No indexable same-host URLs to submit.',
    };
  }

  const fetchFn = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 10_000;
  const chunks = chunkIndexNowUrls(urls, opts.batchSize);
  const batches: IndexNowBatchResult[] = [];

  for (const chunk of chunks) {
    const payload = buildIndexNowPayload({
      siteBaseUrl: base.origin,
      key,
      keyLocation,
      urls: chunk,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetchFn(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'User-Agent': 'FindADumpster-IndexNow/1.0',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      let responseText = '';
      try {
        responseText = (await res.text()).slice(0, 300).trim();
      } catch {
        /* ignore body read errors */
      }

      const desc = describeIndexNowStatus(res.status);
      batches.push({
        status: res.status,
        ok: desc.ok,
        label: desc.label,
        detail: desc.detail,
        urlCount: chunk.length,
        ...(responseText ? { responseText } : {}),
      });
    } catch (err) {
      const detail =
        err instanceof Error ? err.message : 'Network error submitting to IndexNow.';
      batches.push({
        status: 0,
        ok: false,
        label: 'Network error',
        detail,
        urlCount: chunk.length,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  const allOk = batches.length > 0 && batches.every((b) => b.ok);
  const submittedCount = batches.reduce((sum, b) => sum + (b.ok ? b.urlCount : 0), 0);

  return {
    ok: allOk,
    host: base.host,
    keyLocation,
    endpoint,
    submittedCount,
    urls,
    batches,
  };
}

/**
 * Map git-changed repo paths to affected canonical paths so push-to-main workflows only ping
 * URLs whose content actually changed instead of resending unchanged pages.
 */
export function mapChangedFilesToPaths(changedFiles: readonly string[]): {
  paths: string[];
  includeAllSizes: boolean;
  includeAllServices: boolean;
  includeFullSitemap: boolean;
} {
  const paths = new Set<string>();
  let includeAllSizes = false;
  let includeAllServices = false;
  let includeFullSitemap = false;

  for (const raw of changedFiles) {
    const file = raw.trim().replace(/^\.?\//, '');
    if (!file) continue;

    const guideMatch = file.match(/^src\/content\/guides\/([^/]+)\.md$/);
    if (guideMatch) {
      paths.add(`/guides/${guideMatch[1]}`);
      paths.add('/guides');
      paths.add('/');
      continue;
    }

    if (file === 'src/lib/sizes.ts' || file === 'src/routes/_public/sizes.$slug.tsx') {
      paths.add('/sizes');
      includeAllSizes = true;
      continue;
    }

    if (file === 'src/lib/services.ts' || file === 'src/routes/_public/services.$slug.tsx') {
      paths.add('/services');
      includeAllServices = true;
      continue;
    }

    switch (file) {
      case 'src/routes/_public/index.tsx':
      case 'src/lib/home-faqs.ts':
        paths.add('/');
        break;
      case 'src/routes/_public/about.tsx':
        paths.add('/about');
        break;
      case 'src/routes/_public/disclosure.tsx':
        paths.add('/disclosure');
        break;
      case 'src/routes/_public/privacy.tsx':
        paths.add('/privacy');
        break;
      case 'src/routes/_public/terms.tsx':
        paths.add('/terms');
        break;
      case 'src/routes/_public/guides.index.tsx':
        paths.add('/guides');
        break;
      case 'src/routes/_public/sizes.index.tsx':
        paths.add('/sizes');
        break;
      case 'src/routes/_public/services.index.tsx':
        paths.add('/services');
        break;
      case 'src/routes/_public/calculators.index.tsx':
        paths.add('/calculators');
        break;
      case 'src/routes/_public/calculators.cubic-yard-calculator.tsx':
      case 'src/components/CubicYardCalculator.tsx':
      case 'src/lib/cubic-yard-calculator.ts':
        paths.add('/calculators/cubic-yard-calculator');
        paths.add('/calculators');
        break;
      case 'src/routes/_public/calculators.dumpster-weight-calculator.tsx':
      case 'src/components/DumpsterWeightCalculator.tsx':
      case 'src/lib/weight-calculator.ts':
        paths.add('/calculators/dumpster-weight-calculator');
        paths.add('/calculators');
        break;
      case 'src/routes/_public/dumpster-rental.$state.$city.tsx':
      case 'src/routes/_public/dumpster-rental.$state.index.tsx':
      case 'src/routes/_public/operator.$slug.tsx':
        includeFullSitemap = true;
        break;
      default:
        if (file.startsWith('migrations/') || /^public\/[a-f0-9]{16,128}\.txt$/i.test(file)) {
          includeFullSitemap = true;
        }
        break;
    }
  }

  return {
    paths: [...paths],
    includeAllSizes,
    includeAllServices,
    includeFullSitemap,
  };
}
