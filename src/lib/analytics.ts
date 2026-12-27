const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';

export type AffiliateNetwork = 'amazon' | 'cj' | 'direct' | 'other';

const BOT_UA_RE =
  /googlebot|bingbot|bingpreview|slurp|duckduckbot|baiduspider|yandex|sogou|exabot|applebot|facebookexternalhit|facebot|meta-externalagent|meta-externalfetcher|meta-webindexer|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp|pinterestbot|redditbot|embedly|quora link preview|outbrain|vkshare|w3c_validator|skypeuripreview|qwantify|bitlybot|gptbot|oai-searchbot|chatgpt-user|claudebot|claude-web|anthropic-ai|perplexitybot|perplexity-user|bytespider|amazonbot|ccbot|cohere-ai|diffbot|omgili|youbot|deepseekbot|mistralai-user|duckassistbot|timpibot|velenpublicwebcrawler|webzio-extended|iaskspider|petalbot|ahrefsbot|semrushbot|semrush|mj12bot|dotbot|rogerbot|blexbot|dataforseobot|screaming frog|siteauditbot|seokicks|serpstatbot|barkrowler|megaindex|zoominfobot|censys|shodan|netcraft|zgrab|mediapartners-google|adsbot-google|apis-google|google-inspectiontool|storebot-google|googleother|headlesschrome|headless|phantomjs|puppeteer|playwright|selenium|webdriver|cypress|jsdom|happy-dom|lighthouse|chrome-lighthouse|pagespeed|ptst\/|gtmetrix|pingdom|uptimerobot|statuscake|site24x7|checkly|datadog|newrelicpinger|better uptime|better stack|hetrixtools|freshping|node-fetch|undici|axios\/|python-requests|python-urllib|httpx|aiohttp|go-http-client|java\/|okhttp|curl\/|wget\/|libwww-perl|scrapy|mechanize|apache-httpclient|postmanruntime|insomnia|crawler|spider|scraper|iphone os 13_2_3/i;

const CJ_PARTNERS = new Set(['angi', 'garvee', 'choice-home-warranty']);

export interface PostHogConfig {
  token?: string | null;
  host?: string | null;
}

interface FetchLaterInit extends RequestInit {
  activateAfter?: number;
}

type FetchLaterFn = (url: string, init?: FetchLaterInit) => { readonly activated: boolean };

let runtimeConfig: { token: string; host: string } | null = null;
let memoryDistinctId: string | null = null;
let memorySessionId: string | null = null;
let pageLeaveController: AbortController | null = null;
let pageLeaveCleanup: (() => void) | null = null;

function cleanString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export function configurePostHog(config?: PostHogConfig): void {
  const token = cleanString(config?.token);
  if (!token) return;
  const host = (cleanString(config?.host) ?? DEFAULT_POSTHOG_HOST).replace(/\/+$/, '');
  runtimeConfig = { token, host };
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

function generateAnonId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ph_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function getDistinctId(): string {
  if (!memoryDistinctId) memoryDistinctId = generateAnonId();
  return memoryDistinctId;
}

function getSessionId(): string {
  if (!memorySessionId) memorySessionId = generateAnonId();
  return memorySessionId;
}

function getDeviceType(): 'Mobile' | 'Tablet' | 'Desktop' {
  if (typeof window === 'undefined') return 'Desktop';
  const w = window.innerWidth;
  if (w < 768) return 'Mobile';
  if (w < 1024) return 'Tablet';
  return 'Desktop';
}

function extractUtmProps(search: string): Record<string, string> {
  const params = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
    const value = params.get(key);
    if (value) out[key] = value;
  }
  return out;
}

function isExcludedPath(pathname: string): boolean {
  return pathname.startsWith('/admin');
}

function buildPayload(
  token: string,
  event: string,
  properties: Record<string, unknown>,
): string {
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const search = typeof window !== 'undefined' ? window.location.search : '';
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
    timestamp: new Date().toISOString(),
    properties: {
      $lib: 'findadumpster-lite',
      $process_person_profile: false,
      $raw_user_agent: typeof navigator !== 'undefined' ? navigator.userAgent || undefined : undefined,
      $current_url: typeof window !== 'undefined' ? window.location.href : undefined,
      $pathname: pathname,
      $host: typeof window !== 'undefined' ? window.location.host : undefined,
      $referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
      $referring_domain: referringDomain,
      $session_id: getSessionId(),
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
  if (typeof window === 'undefined' || isDoNotTrackEnabled() || isLikelyBot() || isPrerendering()) {
    return false;
  }
  if (isExcludedPath(window.location.pathname)) return false;
  const cfg = getPostHogConfig();
  if (!cfg) return false;
  const payload = buildPayload(cfg.token, event, properties);
  return sendPayloadNow(`${cfg.host}/capture/`, payload);
}

function schedulePageLeave(endpoint: string, token: string, pathname: string): void {
  if (pageLeaveController) {
    pageLeaveController.abort();
    pageLeaveController = null;
  }
  if (pageLeaveCleanup) {
    pageLeaveCleanup();
    pageLeaveCleanup = null;
  }

  const payload = buildPayload(token, '$pageleave', { $pathname: pathname });
  const fetchLaterFn = (globalThis as unknown as { fetchLater?: FetchLaterFn }).fetchLater;
  if (typeof fetchLaterFn === 'function') {
    const controller = new AbortController();
    pageLeaveController = controller;
    try {
      fetchLaterFn(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: payload,
        mode: 'cors',
        signal: controller.signal,
      });
      return;
    } catch {
      pageLeaveController = null;
    }
  }

  let sent = false;
  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden' && !sent) {
      sent = true;
      sendPayloadNow(endpoint, payload);
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  pageLeaveCleanup = () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

export function trackPageView(pathname: string): boolean {
  if (typeof window === 'undefined' || isDoNotTrackEnabled() || isLikelyBot()) return false;
  if (isPrerendering()) {
    document.addEventListener('prerenderingchange', () => void trackPageView(pathname), {
      once: true,
    });
    return false;
  }
  if (isExcludedPath(pathname)) return false;
  const cfg = getPostHogConfig();
  if (!cfg) return false;

  const sent = trackEvent('$pageview', { $pathname: pathname });
  schedulePageLeave(`${cfg.host}/capture/`, cfg.token, pathname);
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
