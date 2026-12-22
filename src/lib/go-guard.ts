import {
  buildPartnerGoPath,
  isAffiliatePartnerId,
  type AffiliateClickContext,
  type AffiliatePartnerId,
  type PartnerRedirectResult,
} from './affiliates';
import { BRAND } from './constants';

export const GO_BASE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer-when-downgrade',
} as const;

const PREFETCH_HEADER_RE = /(?:prefetch|prerender|preview)/i;

/**
 * Known crawler, scraper, headless browser, and non-browser HTTP client UA substrings.
 * Intentionally avoids matching bare "bot" so legitimate devices (e.g. Cubot phones) pass.
 */
export const BLOCKED_UA_TOKENS = [
  'meta-webindexer',
  'meta-externalagent',
  'facebookexternalhit',
  'googlebot',
  'bingbot',
  'bingpreview',
  'bytespider',
  'gptbot',
  'claudebot',
  'amazonbot',
  'applebot',
  'semrush',
  'ahrefs',
  'mj12bot',
  'dotbot',
  'petalbot',
  'yandex',
  'baiduspider',
  'crawler',
  'spider',
  'scraper',
  'headless',
  'puppeteer',
  'playwright',
  'selenium',
  'scrapy',
  'curl/',
  'wget/',
  'python-',
  'go-http-client',
  'axios',
  'node-fetch',
  'undici',
  'okhttp',
  'iphone os 13_2_3',
] as const;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const BLOCKED_UA_RE = new RegExp(BLOCKED_UA_TOKENS.map(escapeRegex).join('|'), 'i');

export type GoGuardDecision =
  | { action: 'allow'; redirectStatus: 302 | 303; reason: string }
  | { action: 'confirm'; reason: string }
  | { action: 'method_not_allowed'; status: 405; reason: string }
  | { action: 'prefetch'; status: 204; reason: string }
  | { action: 'block'; status: 403; reason: string };

/** True when browser prefetch, prerender, or link-preview headers are present. */
export function isPrefetchRequest(headers: Headers): boolean {
  const candidates = [
    headers.get('purpose'),
    headers.get('sec-purpose'),
    headers.get('x-moz'),
  ];
  return candidates.some((val) => Boolean(val && PREFETCH_HEADER_RE.test(val)));
}

/** True when User-Agent is missing/blank or matches a known crawler, bot, headless, or HTTP client. */
export function isBotOrAutomatedUserAgent(userAgent: string | null): boolean {
  if (!userAgent || !userAgent.trim()) return true;
  return BLOCKED_UA_RE.test(userAgent);
}

/** True only when Accept explicitly negotiates HTML (text/html or application/xhtml+xml) with q > 0. */
export function acceptsHtml(acceptHeader: string | null): boolean {
  if (!acceptHeader || !acceptHeader.trim()) return false;
  for (const part of acceptHeader.split(',')) {
    const segments = part.split(';').map((s) => s.trim().toLowerCase());
    const mediaType = segments[0];
    if (mediaType !== 'text/html' && mediaType !== 'application/xhtml+xml') {
      continue;
    }
    const zeroQuality = segments
      .slice(1)
      .some((param) => /^q\s*=\s*0(?:\.0*)?$/.test(param));
    if (!zeroQuality) return true;
  }
  return false;
}

/** Strict origin equality check using URL parsing (rejects prefix spoofing, scheme downgrades, and "null"). */
export function isSameOriginUrl(candidate: string | null, requestOrigin: string): boolean {
  if (!candidate) return false;
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.toLowerCase() === 'null') return false;
  try {
    return new URL(trimmed).origin === requestOrigin;
  } catch {
    return false;
  }
}

/**
 * Evaluate whether a `/go/$partner` request should redirect immediately, show a POST confirmation
 * interstitial, return 204 for prefetches, return 405 for unsupported methods, or be blocked (403).
 */
export function evaluateGoRequest(request: Request): GoGuardDecision {
  const method = request.method.toUpperCase();

  if (method === 'HEAD') {
    return { action: 'method_not_allowed', status: 405, reason: 'head_not_allowed' };
  }
  if (method !== 'GET' && method !== 'POST') {
    return { action: 'method_not_allowed', status: 405, reason: 'method_not_allowed' };
  }

  const headers = request.headers;
  const requestOrigin = new URL(request.url).origin;

  if (method === 'GET') {
    if (isPrefetchRequest(headers)) {
      return { action: 'prefetch', status: 204, reason: 'prefetch_header' };
    }

    if (isBotOrAutomatedUserAgent(headers.get('user-agent'))) {
      return { action: 'block', status: 403, reason: 'bot_or_empty_ua' };
    }

    const secFetchDest = headers.get('sec-fetch-dest')?.trim().toLowerCase() ?? '';
    if (secFetchDest && secFetchDest !== 'document') {
      return { action: 'block', status: 403, reason: 'invalid_fetch_dest' };
    }

    const secFetchMode = headers.get('sec-fetch-mode')?.trim().toLowerCase() ?? '';
    if (secFetchMode && secFetchMode !== 'navigate') {
      return { action: 'block', status: 403, reason: 'invalid_fetch_mode' };
    }

    if (!acceptsHtml(headers.get('accept'))) {
      return { action: 'block', status: 403, reason: 'non_html_accept' };
    }

    const secFetchUser = headers.get('sec-fetch-user')?.trim() ?? '';
    const secFetchSite = headers.get('sec-fetch-site')?.trim().toLowerCase() ?? '';
    const hasSameOriginReferer = isSameOriginUrl(headers.get('referer'), requestOrigin);

    const hasVerifiedUserActivation =
      secFetchUser === '?1' &&
      (!secFetchSite || secFetchSite === 'same-origin' || secFetchSite === 'none');
    const hasTrustedSameOriginReferer =
      hasSameOriginReferer && (!secFetchSite || secFetchSite === 'same-origin');

    if (hasVerifiedUserActivation || hasTrustedSameOriginReferer) {
      return {
        action: 'allow',
        redirectStatus: 302,
        reason: hasVerifiedUserActivation ? 'sec_fetch_user' : 'same_origin_referer',
      };
    }

    return { action: 'confirm', reason: 'unverified_direct_get' };
  }

  // POST: must pass bot/empty UA check, navigation metadata (when present), and same-origin verification.
  if (isBotOrAutomatedUserAgent(headers.get('user-agent'))) {
    return { action: 'block', status: 403, reason: 'bot_or_empty_ua' };
  }

  const secFetchDest = headers.get('sec-fetch-dest')?.trim().toLowerCase() ?? '';
  if (secFetchDest && secFetchDest !== 'document') {
    return { action: 'block', status: 403, reason: 'invalid_fetch_dest' };
  }

  const secFetchMode = headers.get('sec-fetch-mode')?.trim().toLowerCase() ?? '';
  if (secFetchMode && secFetchMode !== 'navigate') {
    return { action: 'block', status: 403, reason: 'invalid_fetch_mode' };
  }

  const secFetchSite = headers.get('sec-fetch-site')?.trim().toLowerCase() ?? '';
  const origin = headers.get('origin');
  const referer = headers.get('referer');

  if (secFetchSite && secFetchSite !== 'same-origin') {
    return { action: 'block', status: 403, reason: 'cross_origin_post' };
  }
  if (origin && !isSameOriginUrl(origin, requestOrigin)) {
    return { action: 'block', status: 403, reason: 'cross_origin_post' };
  }
  if (referer && !isSameOriginUrl(referer, requestOrigin)) {
    return { action: 'block', status: 403, reason: 'cross_origin_post' };
  }

  const verifiedSameOrigin =
    secFetchSite === 'same-origin' ||
    isSameOriginUrl(origin, requestOrigin) ||
    isSameOriginUrl(referer, requestOrigin);

  if (!verifiedSameOrigin) {
    return { action: 'block', status: 403, reason: 'missing_same_origin_post' };
  }

  return { action: 'allow', redirectStatus: 303, reason: 'same_origin_post' };
}

export function extractGoClickContext(requestUrl: string): AffiliateClickContext {
  const sp = new URL(requestUrl).searchParams;
  const clean = (key: string, max = 120) => {
    const v = sp.get(key)?.trim();
    return v ? v.slice(0, max) : undefined;
  };

  return {
    src: clean('src', 64),
    cat: clean('cat', 40),
    city: clean('city', 100),
    state: clean('state', 40),
    citySlug: clean('citySlug', 100),
    stateSlug: clean('stateSlug', 40),
    zip: clean('zip', 20),
    size: clean('size', 20),
    slug: clean('slug', 120),
    from: clean('from', 240),
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeSafeBackPath(rawFrom: string | undefined): string {
  if (!rawFrom) return '/';
  const trimmed = rawFrom.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /[\r\n\0]/.test(trimmed)) {
    return '/';
  }
  try {
    const parsed = new URL(trimmed, 'https://findadumpster.net');
    if (parsed.origin !== 'https://findadumpster.net') return '/';
    const lowerPath = parsed.pathname.toLowerCase();
    if (lowerPath === '/go' || lowerPath.startsWith('/go/')) return '/';
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return '/';
  }
}

function sanitizeGoActionPath(actionPath: string): string {
  const trimmed = actionPath.trim();
  if (!trimmed.startsWith('/go/') || trimmed.startsWith('//') || /[\r\n\0]/.test(trimmed)) {
    throw new Error('Invalid /go/ form action path');
  }
  return trimmed;
}

/**
 * Lightweight, brand-neutral confirmation HTML shown for unverified direct GETs.
 * Never embeds any affiliate/CJ destination URL or partner brand name.
 */
export function buildGoConfirmationHtml(actionPath: string, backPath?: string): string {
  const safeAction = escapeHtml(sanitizeGoActionPath(actionPath));
  const safeBack = escapeHtml(sanitizeSafeBackPath(backPath));
  const siteName = escapeHtml(BRAND.name);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>Continue to Free Quotes | ${siteName}</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 1.5rem;
      background: #f5f5f4;
      color: #121417;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.5;
    }
    .card {
      width: 100%;
      max-width: 28rem;
      background: #ffffff;
      border: 2px solid #121417;
      box-shadow: 6px 6px 0 0 #121417;
      padding: 2rem 1.75rem;
    }
    .bar {
      height: 6px;
      margin: -2rem -1.75rem 1.5rem;
      background: repeating-linear-gradient(-45deg, #ffc800 0 12px, #121417 12px 24px);
    }
    .eyebrow {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #a16207;
    }
    h1 {
      margin: 0.5rem 0 0;
      font-size: 1.5rem;
      line-height: 1.2;
      letter-spacing: -0.02em;
    }
    .copy {
      margin: 0.75rem 0 1.5rem;
      font-size: 0.9375rem;
      color: #374151;
    }
    form { margin: 0; }
    .btn {
      display: inline-flex;
      width: 100%;
      align-items: center;
      justify-content: center;
      padding: 0.875rem 1.25rem;
      border: 2px solid #121417;
      background: #ffc800;
      color: #121417;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 3px 3px 0 0 #121417;
    }
    .btn:hover { background: #eab308; }
    .btn:focus-visible {
      outline: 3px solid #121417;
      outline-offset: 2px;
    }
    .disclosure {
      margin: 1.25rem 0 0;
      padding-top: 1rem;
      border-top: 1px solid #e5e7eb;
      font-size: 0.75rem;
      color: #4b5563;
    }
    .disclosure a, .back a {
      color: #121417;
      font-weight: 600;
    }
    .back {
      margin: 1rem 0 0;
      font-size: 0.8125rem;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="bar" aria-hidden="true"></div>
    <p class="eyebrow">${siteName}</p>
    <h1>Continue to Free Local Quotes</h1>
    <p class="copy">Confirm below to connect with prescreened local hauling and project pros for free, no-obligation quotes.</p>
    <form method="POST" action="${safeAction}">
      <button type="submit" class="btn">Continue to Free Quotes →</button>
    </form>
    <p class="disclosure">You are leaving ${siteName} for an independent quote partner. We may earn a referral commission at no extra cost to you. <a href="/disclosure">Advertising disclosure</a></p>
    <p class="back"><a href="${safeBack}">← Return to ${siteName}</a></p>
  </main>
</body>
</html>`;
}

export function buildMethodNotAllowedResponse(): Response {
  return new Response(null, {
    status: 405,
    headers: {
      Allow: 'GET, POST',
      ...GO_BASE_HEADERS,
    },
  });
}

export function buildPrefetchNoContentResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...GO_BASE_HEADERS,
    },
  });
}

export function buildForbiddenResponse(): Response {
  return new Response('Forbidden', {
    status: 403,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      ...GO_BASE_HEADERS,
    },
  });
}

export function buildPartnerNotFoundResponse(): Response {
  return new Response('Partner not found', {
    status: 404,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      ...GO_BASE_HEADERS,
    },
  });
}

export function buildGoConfirmationResponse(actionPath: string, backPath?: string): Response {
  return new Response(buildGoConfirmationHtml(actionPath, backPath), {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      ...GO_BASE_HEADERS,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Cross-Origin-Resource-Policy': 'same-origin',
      // Omit `form-action` intentionally: Chromium enforces `form-action` on cross-origin
      // 303 redirect targets, which would block the partner handoff after POST confirmation.
      'Content-Security-Policy':
        "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      Vary: 'Accept, Purpose, Sec-Purpose, X-Moz, Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site, Sec-Fetch-User, Referer, User-Agent',
    },
  });
}

export function buildGoRedirectResponse(location: string, status: 302 | 303): Response {
  return new Response(null, {
    status,
    headers: {
      Location: location,
      ...GO_BASE_HEADERS,
    },
  });
}

export type GuardedGoDeps = {
  resolveRedirect: (partner: AffiliatePartnerId, ctx: AffiliateClickContext) => PartnerRedirectResult;
  logClick: (
    partner: AffiliatePartnerId,
    ctx: AffiliateClickContext,
    redirect: PartnerRedirectResult,
  ) => Promise<void>;
};

/**
 * Full request lifecycle for `/go/$partner` (HEAD, GET, POST) with dependency-injected
 * redirect resolution and click logging so every branch is directly unit-testable.
 */
export async function handleGuardedGoRequest(
  request: Request,
  rawPartner: string,
  deps: GuardedGoDeps,
): Promise<Response> {
  const decision = evaluateGoRequest(request);

  if (decision.action === 'method_not_allowed') {
    return buildMethodNotAllowedResponse();
  }

  if (!isAffiliatePartnerId(rawPartner)) {
    return buildPartnerNotFoundResponse();
  }

  if (decision.action === 'prefetch') {
    return buildPrefetchNoContentResponse();
  }

  if (decision.action === 'block') {
    return buildForbiddenResponse();
  }

  const ctx = extractGoClickContext(request.url);

  if (decision.action === 'confirm') {
    return buildGoConfirmationResponse(buildPartnerGoPath(rawPartner, ctx), ctx.from);
  }

  const redirect = deps.resolveRedirect(rawPartner, ctx);

  try {
    await deps.logClick(rawPartner, ctx, redirect);
  } catch {
    /* best-effort click logging */
  }

  return buildGoRedirectResponse(redirect.url, decision.redirectStatus);
}
