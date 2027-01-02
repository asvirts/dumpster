export const ATTR_COOKIE_NAME = 'fad_attr';
const ATTR_STORAGE_KEY = 'fad_attr';
const ATTR_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const PAID_MEDIUM_RE = /^(cpc|ppc|paid|paidsearch|sem)$/i;
const GA_ID_RE = /^(?:G|GT)-[A-Z0-9]{4,32}$/i;

export type PaidAttribution = {
  msclkid?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
};

export type AffiliateNetwork = 'amazon' | 'cj' | 'direct' | 'other';

const BOT_UA_RE =
  /googlebot|bingbot|bingpreview|slurp|duckduckbot|baiduspider|yandex|sogou|exabot|applebot|facebookexternalhit|facebot|meta-externalagent|meta-externalfetcher|meta-webindexer|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp|pinterestbot|redditbot|embedly|quora link preview|outbrain|vkshare|w3c_validator|skypeuripreview|qwantify|bitlybot|gptbot|oai-searchbot|chatgpt-user|claudebot|claude-web|anthropic-ai|perplexitybot|perplexity-user|bytespider|amazonbot|ccbot|cohere-ai|diffbot|omgili|youbot|deepseekbot|mistralai-user|duckassistbot|timpibot|velenpublicwebcrawler|webzio-extended|iaskspider|petalbot|ahrefsbot|semrushbot|semrush|mj12bot|dotbot|rogerbot|blexbot|dataforseobot|screaming frog|siteauditbot|seokicks|serpstatbot|barkrowler|megaindex|zoominfobot|censys|shodan|netcraft|zgrab|mediapartners-google|adsbot-google|apis-google|google-inspectiontool|storebot-google|googleother|headlesschrome|headless|phantomjs|puppeteer|playwright|selenium|webdriver|cypress|jsdom|happy-dom|lighthouse|chrome-lighthouse|pagespeed|ptst\/|gtmetrix|pingdom|uptimerobot|statuscake|site24x7|checkly|datadog|newrelicpinger|better uptime|better stack|hetrixtools|freshping|node-fetch|undici|axios\/|python-requests|python-urllib|httpx|aiohttp|go-http-client|java\/|okhttp|curl\/|wget\/|libwww-perl|scrapy|mechanize|apache-httpclient|postmanruntime|insomnia|crawler|spider|scraper|iphone os 13_2_3/i;

const CJ_PARTNERS = new Set(['angi', 'garvee', 'choice-home-warranty']);

const EVENT_NAME_ALIASES: Record<string, string> = {
  $rageclick: 'rage_click',
  $pageview: 'page_view',
  $pageleave: 'page_leave',
};

type GtagFn = (...args: unknown[]) => void;

type GaWindow = Window & {
  dataLayer?: unknown[];
  gtag?: GtagFn;
};

type UetWindow = Window & {
  uetq?: unknown[];
  UET?: new (opts: Record<string, unknown>) => { push: (arg: string) => void };
};

let runtimeGaId: string | null = null;
let gaLoadedId: string | null = null;
let runtimeUetId: string | null = null;
let uetLoaded = false;
let memoryAttribution: PaidAttribution | null = null;

function cleanString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export function isLocalHostname(hostname?: string): boolean {
  const raw = (hostname ?? (typeof window !== 'undefined' ? window.location.hostname : ''))
    .trim()
    .toLowerCase();
  if (!raw) return false;
  const clean = raw.startsWith('[') && raw.endsWith(']') ? raw.slice(1, -1) : raw;
  return (
    clean === 'localhost' ||
    clean === '127.0.0.1' ||
    clean === '::1' ||
    clean === '0.0.0.0' ||
    clean.endsWith('.localhost')
  );
}

export function resetAnalyticsState(): void {
  runtimeGaId = null;
  gaLoadedId = null;
  runtimeUetId = null;
  uetLoaded = false;
  memoryAttribution = null;
}

export function configureGa(measurementId?: string | null): void {
  const cleaned = cleanString(measurementId);
  runtimeGaId = cleaned && GA_ID_RE.test(cleaned) ? cleaned : null;
}

export function configureMicrosoftUet(uetId?: string | null): void {
  const cleaned = cleanString(uetId);
  runtimeUetId = cleaned && /^[A-Za-z0-9_-]{4,64}$/.test(cleaned) ? cleaned : null;
}

function getGaMeasurementId(): string | null {
  if (runtimeGaId) return runtimeGaId;
  const fromEnv = cleanString(import.meta.env?.PUBLIC_GA_MEASUREMENT_ID);
  return fromEnv && GA_ID_RE.test(fromEnv) ? fromEnv : null;
}

function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { msDoNotTrack?: string };
  const dnt =
    nav.doNotTrack ??
    (typeof window !== 'undefined'
      ? (window as unknown as { doNotTrack?: string }).doNotTrack
      : undefined) ??
    nav.msDoNotTrack;
  return dnt === '1' || dnt === 'yes';
}

export function isPrerendering(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { prerendering?: boolean };
  return doc.prerendering === true || (doc.visibilityState as string) === 'prerender';
}

export function isLikelyBot(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
  if (navigator.webdriver === true) return true;
  const w = window as unknown as Record<string, unknown>;
  if (
    '__playwright__binding__' in w ||
    '__pwInitScripts' in w ||
    '__puppeteer_evaluation_script__' in w ||
    '_phantom' in w ||
    'callPhantom' in w ||
    '__nightmare' in w ||
    'Cypress' in w ||
    '__selenium_unwrapped' in w ||
    '_Selenium_IDE_Recorder' in w ||
    'domAutomation' in w ||
    'domAutomationController' in w
  ) {
    return true;
  }
  if (typeof document !== 'undefined' && document.documentElement?.getAttribute?.('webdriver') != null) {
    return true;
  }
  const ua = navigator.userAgent?.trim() ?? '';
  if (ua.length < 10 || BOT_UA_RE.test(ua)) return true;
  return false;
}

export function classifyPartnerNetwork(partner: string): AffiliateNetwork {
  const normalized = partner.trim().toLowerCase();
  if (normalized === 'amazon') return 'amazon';
  if (CJ_PARTNERS.has(normalized)) return 'cj';
  return 'other';
}

function readSessionStorage(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeSessionStorage(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(key, value);
    }
  } catch {
    // Non-fatal: fall back to in-memory state when storage is unavailable
  }
}

function cleanAttributionValue(value: unknown, maxLen = 128): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeAttribution(raw: Record<string, unknown>): PaidAttribution {
  const out: PaidAttribution = {};
  const msclkid = cleanAttributionValue(raw.msclkid, 128);
  const utm_source = cleanAttributionValue(raw.utm_source, 80);
  const utm_medium = cleanAttributionValue(raw.utm_medium, 80);
  const utm_campaign = cleanAttributionValue(raw.utm_campaign, 120);
  const utm_term = cleanAttributionValue(raw.utm_term, 120);
  const utm_content = cleanAttributionValue(raw.utm_content, 120);
  if (msclkid) out.msclkid = msclkid;
  if (utm_source) out.utm_source = utm_source;
  if (utm_medium) out.utm_medium = utm_medium;
  if (utm_campaign) out.utm_campaign = utm_campaign;
  if (utm_term) out.utm_term = utm_term;
  if (utm_content) out.utm_content = utm_content;
  return out;
}

/**
 * Parse a `fad_attr` attribution payload from either raw JSON or a full `Cookie` header string.
 */
export function parseAttributionCookie(raw: string | null | undefined): PaidAttribution {
  if (!raw || typeof raw !== 'string') return {};
  let candidate = raw.trim();
  if (!candidate) return {};

  if (!candidate.startsWith('{') && !candidate.startsWith('%7B') && !candidate.startsWith('%7b')) {
    const parts = candidate.split(';');
    let matched: string | null = null;
    for (const part of parts) {
      const eq = part.indexOf('=');
      if (eq === -1) continue;
      const name = part.slice(0, eq).trim();
      if (name === ATTR_COOKIE_NAME) {
        matched = part.slice(eq + 1).trim();
        break;
      }
    }
    if (!matched) return {};
    candidate = matched;
  }

  try {
    const decoded = candidate.startsWith('{') ? candidate : decodeURIComponent(candidate);
    const parsed = JSON.parse(decoded) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return sanitizeAttribution(parsed as Record<string, unknown>);
  } catch {
    return {};
  }
}

/**
 * Derive a paid campaign slug from persisted attribution when the visit came from paid search.
 * Returns `undefined` for organic / direct traffic.
 */
export function paidCampaignFromAttribution(
  attr: PaidAttribution | null | undefined,
): string | undefined {
  if (!attr) return undefined;
  const hasPaidClick = Boolean(attr.msclkid);
  const hasPaidMedium = Boolean(attr.utm_medium && PAID_MEDIUM_RE.test(attr.utm_medium));
  if (!hasPaidClick && !hasPaidMedium) return undefined;
  if (attr.utm_campaign) return attr.utm_campaign;
  return hasPaidClick ? 'msads' : 'paid';
}

export function readAttribution(): PaidAttribution {
  const fromSession = parseAttributionCookie(readSessionStorage(ATTR_STORAGE_KEY));
  if (Object.keys(fromSession).length > 0) {
    memoryAttribution = fromSession;
    return fromSession;
  }
  if (typeof document !== 'undefined' && typeof document.cookie === 'string' && document.cookie) {
    const fromCookie = parseAttributionCookie(document.cookie);
    if (Object.keys(fromCookie).length > 0) {
      memoryAttribution = fromCookie;
      return fromCookie;
    }
  }
  return memoryAttribution ?? {};
}

/**
 * Capture `msclkid` and `utm_*` from the current URL query string, merge with
 * any existing attribution, and persist to `sessionStorage` + the `fad_attr`
 * first-party cookie (30-day TTL) so `/go/$partner` and `/api/track-call` can read it.
 */
export function captureAttribution(search?: string): PaidAttribution {
  const query = search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const existing = readAttribution();
  if (!query) return existing;

  const params = new URLSearchParams(query);
  const incoming: Record<string, unknown> = {};
  for (const key of [
    'msclkid',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
  ]) {
    const value = params.get(key);
    if (value) incoming[key] = value;
  }

  const cleanIncoming = sanitizeAttribution(incoming);
  if (Object.keys(cleanIncoming).length === 0) return existing;

  const merged: PaidAttribution = { ...existing, ...cleanIncoming };
  memoryAttribution = merged;
  const serialized = JSON.stringify(merged);
  writeSessionStorage(ATTR_STORAGE_KEY, serialized);

  if (typeof document !== 'undefined') {
    try {
      const secure =
        typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${ATTR_COOKIE_NAME}=${encodeURIComponent(serialized)}; Path=/; Max-Age=${ATTR_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
    } catch {
      /* ignore cookie write failures in restricted environments */
    }
  }

  return merged;
}

function canFireUet(): boolean {
  if (!runtimeUetId) return false;
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    isLocalHostname() ||
    isDoNotTrackEnabled() ||
    isLikelyBot() ||
    isPrerendering()
  ) {
    return false;
  }
  if (isExcludedPath(window.location.pathname)) return false;
  return true;
}

/**
 * Lazily inject Microsoft Advertising UET (`bat.js`) once when `MICROSOFT_UET_ID`
 * is configured in Worker env. No-op on localhost, bots, DNT, or `/admin`.
 */
export function loadMicrosoftUet(): boolean {
  if (!canFireUet() || !runtimeUetId) return false;
  if (uetLoaded) return true;
  if (typeof document.createElement !== 'function' || !document.head) return false;

  const w = window as unknown as UetWindow;
  w.uetq = w.uetq || [];
  const tagId = runtimeUetId;

  const script = document.createElement('script');
  script.src = 'https://bat.bing.com/bat.js';
  script.async = true;
  script.dataset.uetId = tagId;
  script.onload = () => {
    try {
      if (typeof w.UET === 'function') {
        const uet = new w.UET({
          ti: tagId,
          q: w.uetq,
          enableAutoSpaTracking: true,
        });
        uet.push('pageLoad');
      }
    } catch {
      /* non-fatal UET init error */
    }
  };
  document.head.appendChild(script);
  uetLoaded = true;
  return true;
}

/** Push a Microsoft UET custom conversion event (`call_click`, `affiliate_click`, etc.). */
export function trackUetEvent(
  action: string,
  params: Record<string, string | number | undefined> = {},
): boolean {
  if (!canFireUet()) return false;
  const w = window as unknown as UetWindow;
  w.uetq = w.uetq || [];
  const cleanParams: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') cleanParams[k] = v;
  }
  w.uetq.push('event', action, cleanParams);
  return true;
}

/** Pages whose URL is a credential, so no analytics script may see it. */
export function isSecretLinkPath(pathname: string): boolean {
  // The router ignores case, so this must too.
  return pathname.toLowerCase().startsWith('/unlock/');
}

export function isExcludedPath(pathname: string): boolean {
  // Unlock links are secret: whoever has the URL can see the lead.
  return pathname.startsWith('/admin') || isSecretLinkPath(pathname);
}

function ensureGtagFn(w: GaWindow): GtagFn {
  w.dataLayer = w.dataLayer || [];
  if (typeof w.gtag !== 'function') {
    w.gtag = function gtag() {
      // gtag.js expects native Arguments objects in dataLayer.
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
  }
  return w.gtag;
}

/**
 * Lazily inject Google Analytics 4 (`gtag.js`) once when `PUBLIC_GA_MEASUREMENT_ID`
 * is configured. Disables automatic page_view so SPA route tracking controls every pageview.
 * Skips localhost, bots, and excluded paths; waits if the page is prerendering.
 */
export function loadGa(): boolean {
  const id = getGaMeasurementId();
  if (!id) return false;
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    isLocalHostname() ||
    isLikelyBot()
  ) {
    return false;
  }
  if (isExcludedPath(window.location.pathname)) return false;
  if (isPrerendering()) {
    document.addEventListener('prerenderingchange', () => void loadGa(), { once: true });
    return false;
  }
  if (gaLoadedId === id) return true;

  const w = window as unknown as GaWindow;
  const gtag = ensureGtagFn(w);

  if (typeof document.createElement === 'function' && document.head) {
    const src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    const alreadyInDom =
      typeof document.querySelector === 'function' &&
      Boolean(document.querySelector(`script[src="${src}"]`));
    if (!alreadyInDom) {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
    }
  }

  gtag('js', new Date());
  gtag('config', id, { send_page_view: false });
  gaLoadedId = id;
  return true;
}

export function sanitizeGaEventName(event: string): string {
  const trimmed = event.trim();
  if (trimmed in EVENT_NAME_ALIASES) return EVENT_NAME_ALIASES[trimmed];
  const cleaned = trimmed
    .replace(/^\$+/, '')
    .replace(/[^a-zA-Z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  if (!cleaned) return '';
  return /^[a-zA-Z]/.test(cleaned) ? cleaned : `e_${cleaned}`.slice(0, 40);
}

function sanitizeGaParams(properties: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (key.startsWith('$')) continue;
    if (value === undefined) continue;
    clean[key] = value;
  }
  return clean;
}

export function trackEvent(
  event: string,
  properties: Record<string, unknown> = {},
): boolean {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    isLocalHostname() ||
    isLikelyBot() ||
    isPrerendering()
  ) {
    return false;
  }
  if (isExcludedPath(window.location.pathname)) return false;
  if (!loadGa()) return false;

  const eventName = sanitizeGaEventName(event);
  if (!eventName) return false;

  const w = window as unknown as GaWindow;
  if (typeof w.gtag !== 'function') return false;
  w.gtag('event', eventName, sanitizeGaParams(properties));
  return true;
}

export function trackPageView(pathname: string): boolean {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    isLocalHostname() ||
    isLikelyBot()
  ) {
    return false;
  }
  if (isPrerendering()) {
    document.addEventListener('prerenderingchange', () => void trackPageView(pathname), {
      once: true,
    });
    return false;
  }
  if (isExcludedPath(pathname) || isExcludedPath(window.location.pathname)) return false;
  if (!loadGa()) return false;

  const w = window as unknown as GaWindow;
  if (typeof w.gtag !== 'function') return false;
  w.gtag('event', 'page_view', {
    page_location: window.location.href,
    page_path: pathname + window.location.search,
    page_title: document.title,
  });
  return true;
}

export function installAffiliateClickTracker(): () => void {
  if (typeof document === 'undefined') return () => undefined;

  const onActivate = (event: MouseEvent) => {
    if (!event.isTrusted) return;
    if (event.type === 'auxclick' && event.button !== 1) return;
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    if (anchor.dataset.affiliateTracked === '1') return;
    const href = anchor.getAttribute('href');
    if (!href) return;

    try {
      const url = new URL(href, window.location.origin);
      if (url.pathname.startsWith('/go/')) {
        const partner = decodeURIComponent(
          url.pathname.slice('/go/'.length).replace(/\/+$/, ''),
        ).toLowerCase();
        if (!partner) return;
        const src = url.searchParams.get('src') || undefined;
        const defaultCategory =
          partner === 'angi'
            ? 'waste'
            : partner === 'choice-home-warranty'
              ? 'avoid-repairs'
              : undefined;
        trackEvent('affiliate_click', {
          affiliate_network: classifyPartnerNetwork(partner),
          partner,
          is_live_affiliate: true,
          placement: url.searchParams.get('placement') || src || 'direct',
          src,
          category: url.searchParams.get('cat') || defaultCategory,
          city: url.searchParams.get('city') || undefined,
          state: url.searchParams.get('state') || undefined,
          size: url.searchParams.get('size') || undefined,
          slug: url.searchParams.get('slug') || undefined,
          source_path: window.location.pathname,
        });
        trackUetEvent('affiliate_click', {
          event_category: 'affiliate',
          event_label: partner,
        });
        return;
      }

      const host = url.hostname.toLowerCase();
      if ((host === 'www.amazon.com' || host === 'amazon.com') && url.searchParams.has('tag')) {
        trackEvent('affiliate_click', {
          affiliate_network: 'amazon' satisfies AffiliateNetwork,
          partner: 'amazon',
          is_live_affiliate: true,
          placement: anchor.dataset.affiliatePlacement || 'amazon-direct',
          category: anchor.dataset.affiliateItem || undefined,
          amazon_tag: url.searchParams.get('tag') || undefined,
          source_path: window.location.pathname,
        });
      }
    } catch {
      // Ignore malformed hrefs
    }
  };

  document.addEventListener('click', onActivate, { capture: true });
  document.addEventListener('auxclick', onActivate, { capture: true });
  return () => {
    document.removeEventListener('click', onActivate, { capture: true });
    document.removeEventListener('auxclick', onActivate, { capture: true });
  };
}
