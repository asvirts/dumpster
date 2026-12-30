const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';
const DISTINCT_ID_STORAGE_KEY = 'ph_lite_did';
const SESSION_STORAGE_KEY = 'ph_lite_sid';
const SESSION_IDLE_MS = 30 * 60 * 1000;
const SESSION_MAX_MS = 24 * 60 * 60 * 1000;
const UUID_V7_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const ATTR_COOKIE_NAME = 'fad_attr';
const ATTR_STORAGE_KEY = 'fad_attr';
const ATTR_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const PAID_MEDIUM_RE = /^(cpc|ppc|paid|paidsearch|sem)$/i;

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

export interface PostHogConfig {
  token?: string | null;
  host?: string | null;
}

interface StoredSession {
  id: string;
  createdAt: number;
  lastActivityAt: number;
}

let runtimeConfig: { token: string; host: string } | null = null;
let runtimeUetId: string | null = null;
let uetLoaded = false;
let memoryDistinctId: string | null = null;
let memorySession: StoredSession | null = null;
let memoryAttribution: PaidAttribution | null = null;
let flushActivePageLeave: (() => void) | null = null;
let cleanupActivePageLeave: (() => void) | null = null;

function cleanString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export function isValidUuidV7(value: unknown): value is string {
  return typeof value === 'string' && UUID_V7_RE.test(value);
}

export function generateUuidV7(nowMs = Date.now()): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let ts = Math.max(0, Math.floor(nowMs));
  for (let i = 5; i >= 0; i--) {
    bytes[i] = ts % 256;
    ts = Math.floor(ts / 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  let hex = '';
  for (let i = 0; i < 16; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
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
  if (cleanupActivePageLeave) {
    cleanupActivePageLeave();
    cleanupActivePageLeave = null;
  }
  flushActivePageLeave = null;
  runtimeConfig = null;
  runtimeUetId = null;
  uetLoaded = false;
  memoryDistinctId = null;
  memorySession = null;
  memoryAttribution = null;
}

export function configurePostHog(config?: PostHogConfig): void {
  const token = cleanString(config?.token);
  if (!token) return;
  const host = (cleanString(config?.host) ?? DEFAULT_POSTHOG_HOST).replace(/\/+$/, '');
  runtimeConfig = { token, host };
}

export function configureMicrosoftUet(uetId?: string | null): void {
  const cleaned = cleanString(uetId);
  runtimeUetId = cleaned && /^[A-Za-z0-9_-]{4,64}$/.test(cleaned) ? cleaned : null;
}

function getPostHogConfig(): { token: string; host: string } | null {
  if (runtimeConfig) return runtimeConfig;
  const token = cleanString(import.meta.env?.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN);
  if (!token) return null;
  const host = (cleanString(import.meta.env?.VITE_PUBLIC_POSTHOG_HOST) ?? DEFAULT_POSTHOG_HOST).replace(
    /\/+$/,
    '',
  );
  return { token, host };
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

function getDistinctId(): string {
  const stored = cleanString(readSessionStorage(DISTINCT_ID_STORAGE_KEY));
  if (stored) {
    memoryDistinctId = stored;
    return stored;
  }
  if (!memoryDistinctId) {
    memoryDistinctId = generateUuidV7();
  }
  writeSessionStorage(DISTINCT_ID_STORAGE_KEY, memoryDistinctId);
  return memoryDistinctId;
}

function parseStoredSession(raw: string | null): StoredSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (
      isValidUuidV7(parsed.id) &&
      typeof parsed.createdAt === 'number' &&
      Number.isFinite(parsed.createdAt) &&
      typeof parsed.lastActivityAt === 'number' &&
      Number.isFinite(parsed.lastActivityAt)
    ) {
      return {
        id: parsed.id,
        createdAt: parsed.createdAt,
        lastActivityAt: parsed.lastActivityAt,
      };
    }
  } catch {
    // Rotate legacy or corrupted session values
  }
  return null;
}

function isSessionActive(session: StoredSession | null, nowMs: number): session is StoredSession {
  if (!session || !isValidUuidV7(session.id)) return false;
  if (session.createdAt > nowMs + 60_000) return false;
  if (nowMs - session.lastActivityAt >= SESSION_IDLE_MS) return false;
  if (nowMs - session.createdAt >= SESSION_MAX_MS) return false;
  return true;
}

export function getSessionId(nowMs = Date.now()): string {
  const existing = parseStoredSession(readSessionStorage(SESSION_STORAGE_KEY)) ?? memorySession;
  const session: StoredSession = isSessionActive(existing, nowMs)
    ? { id: existing.id, createdAt: existing.createdAt, lastActivityAt: nowMs }
    : { id: generateUuidV7(nowMs), createdAt: nowMs, lastActivityAt: nowMs };
  memorySession = session;
  writeSessionStorage(SESSION_STORAGE_KEY, JSON.stringify(session));
  return session.id;
}

function getDeviceType(): 'Mobile' | 'Tablet' | 'Desktop' {
  if (typeof window === 'undefined') return 'Desktop';
  const w = window.innerWidth;
  if (w < 768) return 'Mobile';
  if (w < 1024) return 'Tablet';
  return 'Desktop';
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

type UetWindow = Window & {
  uetq?: unknown[];
  UET?: new (opts: Record<string, unknown>) => { push: (arg: string) => void };
};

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

function extractUtmProps(search: string): Record<string, string> {
  const persisted = readAttribution();
  const params = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const key of [
    'msclkid',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
  ] as const) {
    const value = params.get(key) || persisted[key];
    if (value) out[key] = value;
  }
  return out;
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

function buildPayload(
  token: string,
  event: string,
  properties: Record<string, unknown>,
  options?: { search?: string; nowMs?: number },
): string {
  const nowMs = options?.nowMs ?? Date.now();
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const search = options?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  let referringDomain: string | undefined;
  try {
    if (typeof document !== 'undefined' && document.referrer) {
      referringDomain = new URL(document.referrer).hostname;
    }
  } catch {
    referringDomain = undefined;
  }

  return JSON.stringify({
    api_key: token,
    event,
    distinct_id: getDistinctId(),
    timestamp: new Date(nowMs).toISOString(),
    properties: {
      $lib: 'findadumpster-lite',
      $process_person_profile: false,
      $raw_user_agent: typeof navigator !== 'undefined' ? navigator.userAgent || undefined : undefined,
      $current_url: typeof window !== 'undefined' ? window.location.href : undefined,
      $pathname: pathname,
      $host: typeof window !== 'undefined' ? window.location.host : undefined,
      $referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
      $referring_domain: referringDomain,
      $session_id: getSessionId(nowMs),
      $viewport_width: typeof window !== 'undefined' ? window.innerWidth : undefined,
      $viewport_height: typeof window !== 'undefined' ? window.innerHeight : undefined,
      $screen_width: typeof window !== 'undefined' ? window.screen?.width : undefined,
      $screen_height: typeof window !== 'undefined' ? window.screen?.height : undefined,
      $device_type: getDeviceType(),
      ...extractUtmProps(search),
      ...properties,
    },
  });
}

function sendPayloadNow(endpoint: string, payload: string): boolean {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'text/plain' });
      if (navigator.sendBeacon(endpoint, blob)) return true;
    }
  } catch {
    // Fall through to keepalive fetch
  }

  try {
    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: payload,
      keepalive: true,
      mode: 'cors',
    }).catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

export function trackEvent(
  event: string,
  properties: Record<string, unknown> = {},
): boolean {
  if (
    typeof window === 'undefined' ||
    isLocalHostname() ||
    isDoNotTrackEnabled() ||
    isLikelyBot() ||
    isPrerendering()
  ) {
    return false;
  }
  if (isExcludedPath(window.location.pathname)) return false;
  const cfg = getPostHogConfig();
  if (!cfg) return false;
  const payload = buildPayload(cfg.token, event, properties);
  return sendPayloadNow(`${cfg.host}/capture/`, payload);
}

function armPageLeave(
  endpoint: string,
  token: string,
  pathname: string,
  url: string,
  search: string,
  startedAt: number,
): void {
  if (cleanupActivePageLeave) {
    cleanupActivePageLeave();
    cleanupActivePageLeave = null;
  }
  flushActivePageLeave = null;

  let sent = false;
  const cleanup = () => {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', emitLeave);
    }
    if (cleanupActivePageLeave === cleanup) cleanupActivePageLeave = null;
    if (flushActivePageLeave === emitLeave) flushActivePageLeave = null;
  };

  const emitLeave = () => {
    if (sent) return;
    sent = true;
    cleanup();
    const nowMs = Date.now();
    const durationSeconds = Math.max(0, Number(((nowMs - startedAt) / 1000).toFixed(2)));
    const payload = buildPayload(
      token,
      '$pageleave',
      {
        $current_url: url,
        $pathname: pathname,
        $prev_pageview_pathname: pathname,
        $prev_pageview_duration: durationSeconds,
      },
      { search, nowMs },
    );
    sendPayloadNow(endpoint, payload);
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      emitLeave();
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', emitLeave);
  }
  cleanupActivePageLeave = cleanup;
  flushActivePageLeave = emitLeave;
}

export function trackPageView(pathname: string): boolean {
  if (typeof window === 'undefined' || isLocalHostname() || isDoNotTrackEnabled() || isLikelyBot()) {
    return false;
  }
  if (isPrerendering()) {
    document.addEventListener('prerenderingchange', () => void trackPageView(pathname), {
      once: true,
    });
    return false;
  }
  if (flushActivePageLeave) {
    flushActivePageLeave();
  }
  if (isExcludedPath(pathname)) return false;
  const cfg = getPostHogConfig();
  if (!cfg) return false;

  const startedAt = Date.now();
  const currentUrl = window.location.href;
  const currentSearch = window.location.search;
  const payload = buildPayload(cfg.token, '$pageview', { $pathname: pathname }, { nowMs: startedAt });
  const sent = sendPayloadNow(`${cfg.host}/capture/`, payload);
  if (sent) {
    armPageLeave(`${cfg.host}/capture/`, cfg.token, pathname, currentUrl, currentSearch, startedAt);
  }
  return sent;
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
        trackEvent('affiliate_click', {
          affiliate_network: classifyPartnerNetwork(partner),
          partner,
          is_live_affiliate: true,
          placement: url.searchParams.get('placement') || url.searchParams.get('src') || 'direct',
          category: url.searchParams.get('cat') || undefined,
          city: url.searchParams.get('city') || undefined,
          state: url.searchParams.get('state') || undefined,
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
