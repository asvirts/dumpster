import { afterEach, describe, expect, test } from 'bun:test';
import {
  ATTR_COOKIE_NAME,
  captureAttribution,
  configureMicrosoftUet,
  configurePostHog,
  generateUuidV7,
  getSessionId,
  isLocalHostname,
  isValidUuidV7,
  paidCampaignFromAttribution,
  parseAttributionCookie,
  readAttribution,
  resetAnalyticsState,
  trackEvent,
  trackPageView,
  trackUetEvent,
} from './analytics';

interface MockEnv {
  sent: Array<Record<string, unknown>>;
  sessionStore: Map<string, string>;
  setUrl: (href: string) => void;
  hideDocument: () => void;
  firePageHide: () => void;
  restore: () => void;
}

function installBrowserMock(initialHref = 'https://findadumpster.app/tx/dallas/'): MockEnv {
  const origWindow = globalThis.window;
  const origDocument = globalThis.document;
  const origNavigator = globalThis.navigator;

  const sent: Array<Record<string, unknown>> = [];
  const sessionStore = new Map<string, string>();
  const docListeners = new Map<string, Set<EventListener>>();
  const winListeners = new Map<string, Set<EventListener>>();

  let currentUrl = new URL(initialHref);
  let visibilityState = 'visible';
  let cookieJar = '';

  const makeStorage = (map: Map<string, string>) => ({
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  });

  const mockWindow = {
    get location() {
      return {
        href: currentUrl.href,
        origin: currentUrl.origin,
        protocol: currentUrl.protocol,
        host: currentUrl.host,
        hostname: currentUrl.hostname,
        pathname: currentUrl.pathname,
        search: currentUrl.search,
      };
    },
    innerWidth: 1280,
    innerHeight: 800,
    screen: { width: 1440, height: 900 },
    sessionStorage: makeStorage(sessionStore),
    addEventListener: (type: string, fn: EventListener) => {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: EventListener) => {
      winListeners.get(type)?.delete(fn);
    },
  };

  const mockDocument = {
    get visibilityState() {
      return visibilityState;
    },
    get cookie() {
      return cookieJar;
    },
    set cookie(val: string) {
      cookieJar = val.split(';')[0] ?? '';
    },
    referrer: 'https://www.google.com/',
    documentElement: { getAttribute: () => null },
    addEventListener: (type: string, fn: EventListener) => {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: EventListener) => {
      docListeners.get(type)?.delete(fn);
    },
  };

  const mockNavigator = {
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    webdriver: false,
    doNotTrack: null,
    sendBeacon: (_url: string, body: Blob) => {
      void body.text().then((txt) => sent.push(JSON.parse(txt) as Record<string, unknown>));
      return true;
    },
  };

  Object.defineProperty(globalThis, 'window', { value: mockWindow, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'document', { value: mockDocument, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'navigator', { value: mockNavigator, configurable: true, writable: true });

  return {
    sent,
    sessionStore,
    setUrl: (href: string) => {
      currentUrl = new URL(href);
    },
    hideDocument: () => {
      visibilityState = 'hidden';
      for (const fn of [...(docListeners.get('visibilitychange') ?? [])]) {
        fn({} as Event);
      }
    },
    firePageHide: () => {
      for (const fn of [...(winListeners.get('pagehide') ?? [])]) {
        fn({} as Event);
      }
    },
    restore: () => {
      resetAnalyticsState();
      Object.defineProperty(globalThis, 'window', { value: origWindow, configurable: true, writable: true });
      Object.defineProperty(globalThis, 'document', { value: origDocument, configurable: true, writable: true });
      Object.defineProperty(globalThis, 'navigator', { value: origNavigator, configurable: true, writable: true });
    },
  };
}

async function flushMicrotasks(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('findadumpster-lite PostHog tracker', () => {
  let env: MockEnv | null = null;
  const realDateNow = Date.now;

  afterEach(() => {
    Date.now = realDateNow;
    env?.restore();
    env = null;
  });

  test('generates valid RFC 9562 UUIDv7 session IDs and rotates on idle/max expiry', () => {
    const ts = Date.parse('2026-12-27T12:34:56.789Z');
    const id = generateUuidV7(ts);
    expect(isValidUuidV7(id)).toBe(true);
    expect(Number.parseInt(id.replaceAll('-', '').slice(0, 12), 16)).toBe(ts);

    env = installBrowserMock();
    const s1 = getSessionId(ts);
    expect(getSessionId(ts + 5 * 60 * 1000)).toBe(s1);
    const s2 = getSessionId(ts + 35 * 60 * 1000);
    expect(s2).not.toBe(s1);
    expect(isValidUuidV7(s2)).toBe(true);
  });

  test('blocks localhost and loopback hosts', () => {
    expect(isLocalHostname('localhost')).toBe(true);
    expect(isLocalHostname('127.0.0.1')).toBe(true);
    expect(isLocalHostname('[::1]')).toBe(true);
    expect(isLocalHostname('findadumpster.app')).toBe(false);

    env = installBrowserMock('http://localhost:5173/');
    configurePostHog({ token: 'phc_test' });
    expect(trackPageView('/')).toBe(false);
    expect(trackEvent('affiliate_click', { partner: 'angi' })).toBe(false);
  });

  test('sends dynamic leave-time $pageleave with duration once per pageview', async () => {
    env = installBrowserMock('https://findadumpster.app/tx/dallas/');
    configurePostHog({ token: 'phc_test' });

    let now = Date.parse('2026-12-27T12:00:00.000Z');
    Date.now = () => now;

    expect(trackPageView('/tx/dallas/')).toBe(true);

    now += 12_250;
    env.setUrl('https://findadumpster.app/guides/dumpster-sizes/');
    expect(trackPageView('/guides/dumpster-sizes/')).toBe(true);

    now += 4_000;
    env.hideDocument();
    env.firePageHide();

    await flushMicrotasks();
    expect(env.sent).toHaveLength(4);

    const [pv1, leave1, , leave2] = env.sent;
    const leave1Props = leave1.properties as Record<string, unknown>;
    const leave2Props = leave2.properties as Record<string, unknown>;

    expect(leave1.event).toBe('$pageleave');
    expect(leave1.timestamp).toBe('2026-12-27T12:00:12.250Z');
    expect(leave1Props.$pathname).toBe('/tx/dallas/');
    expect(leave1Props.$prev_pageview_duration).toBe(12.25);
    expect(leave1Props.$session_id).toBe((pv1.properties as Record<string, unknown>).$session_id);

    expect(leave2.event).toBe('$pageleave');
    expect(leave2.timestamp).toBe('2026-12-27T12:00:16.250Z');
    expect(leave2Props.$pathname).toBe('/guides/dumpster-sizes/');
    expect(leave2Props.$prev_pageview_duration).toBe(4);
  });

  test('persists msclkid/utm params into fad_attr cookie and classifies paid vs organic visits', () => {
    env = installBrowserMock(
      'https://findadumpster.net/sizes/20-yard?msclkid=clk_dump_42&utm_source=bing&utm_medium=cpc&utm_campaign=dumpster-20yd',
    );
    const captured = captureAttribution();
    expect(captured).toEqual({
      msclkid: 'clk_dump_42',
      utm_source: 'bing',
      utm_medium: 'cpc',
      utm_campaign: 'dumpster-20yd',
    });
    expect(document.cookie).toContain(`${ATTR_COOKIE_NAME}=`);
    expect(readAttribution()).toEqual(captured);

    const fromHeader = parseAttributionCookie(`other=1; ${document.cookie}; theme=dark`);
    expect(fromHeader).toEqual(captured);
    expect(paidCampaignFromAttribution(fromHeader)).toBe('dumpster-20yd');

    // Organic visits stay unprefixed
    expect(
      paidCampaignFromAttribution(
        parseAttributionCookie(JSON.stringify({ utm_source: 'google', utm_medium: 'organic' })),
      ),
    ).toBeUndefined();
    expect(
      paidCampaignFromAttribution(parseAttributionCookie(JSON.stringify({ msclkid: 'clk_only' }))),
    ).toBe('msads');
  });

  test('gates Microsoft UET events on configured tag ID and non-admin production routes', () => {
    env = installBrowserMock('https://findadumpster.net/sizes/20-yard');
    expect(trackUetEvent('call_click', { event_category: 'pay_per_call' })).toBe(false);

    configureMicrosoftUet('12345678');
    expect(
      trackUetEvent('call_click', { event_category: 'pay_per_call', event_label: '20-yard' }),
    ).toBe(true);
    const uetq = (window as unknown as { uetq?: unknown[] }).uetq;
    expect(uetq).toEqual([
      'event',
      'call_click',
      { event_category: 'pay_per_call', event_label: '20-yard' },
    ]);

    env.setUrl('https://findadumpster.net/admin/monetization');
    expect(trackUetEvent('call_click', { event_category: 'pay_per_call' })).toBe(false);
  });
});
