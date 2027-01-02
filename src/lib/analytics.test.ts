import { afterEach, describe, expect, test } from 'bun:test';
import {
  ATTR_COOKIE_NAME,
  captureAttribution,
  configureGa,
  configureMicrosoftUet,
  installAffiliateClickTracker,
  isLocalHostname,
  loadGa,
  paidCampaignFromAttribution,
  parseAttributionCookie,
  readAttribution,
  resetAnalyticsState,
  sanitizeGaEventName,
  trackEvent,
  trackPageView,
  trackUetEvent,
} from './analytics';

interface MockScriptElement {
  tagName: string;
  src: string;
  async: boolean;
  dataset: Record<string, string>;
  onload?: () => void;
}

interface MockEnv {
  scripts: MockScriptElement[];
  sessionStore: Map<string, string>;
  setUrl: (href: string) => void;
  setTitle: (title: string) => void;
  setPrerendering: (val: boolean) => void;
  setUserAgent: (ua: string) => void;
  setWebdriver: (val: boolean) => void;
  firePrerenderingChange: () => void;
  dispatchDocEvent: (type: string, event: unknown) => void;
  getDataLayerCalls: () => unknown[][];
  restore: () => void;
}

function installBrowserMock(
  initialHref = 'https://findadumpster.net/dumpster-rental/tx/dallas',
): MockEnv {
  const origWindow = globalThis.window;
  const origDocument = globalThis.document;
  const origNavigator = globalThis.navigator;

  const scripts: MockScriptElement[] = [];
  const sessionStore = new Map<string, string>();
  const docListeners = new Map<string, Set<{ fn: EventListener; once: boolean }>>();

  let currentUrl = new URL(initialHref);
  let title = 'Dallas Dumpster Rental | Find A Dumpster';
  let prerendering = false;
  let visibilityState = 'visible';
  let cookieJar = '';
  let userAgent =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  let webdriver = false;

  const makeStorage = (map: Map<string, string>) => ({
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  });

  const mockWindow: Record<string, unknown> = {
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
  };

  const mockDocument = {
    get title() {
      return title;
    },
    get prerendering() {
      return prerendering;
    },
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
    head: {
      appendChild: (el: MockScriptElement) => {
        scripts.push(el);
        return el;
      },
    },
    createElement: (tag: string): MockScriptElement => ({
      tagName: tag.toUpperCase(),
      src: '',
      async: false,
      dataset: {},
    }),
    querySelector: (selector: string) => {
      const m = /^script\[src="([^"]+)"\]$/.exec(selector);
      if (!m) return null;
      return scripts.find((s) => s.src === m[1]) ?? null;
    },
    addEventListener: (
      type: string,
      fn: EventListener,
      options?: boolean | AddEventListenerOptions,
    ) => {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      const once = typeof options === 'object' && Boolean(options?.once);
      docListeners.get(type)!.add({ fn, once });
    },
    removeEventListener: (type: string, fn: EventListener) => {
      const set = docListeners.get(type);
      if (!set) return;
      for (const entry of set) {
        if (entry.fn === fn) set.delete(entry);
      }
    },
  };

  const mockNavigator = {
    get userAgent() {
      return userAgent;
    },
    get webdriver() {
      return webdriver;
    },
    doNotTrack: null,
  };

  Object.defineProperty(globalThis, 'window', { value: mockWindow, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'document', { value: mockDocument, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'navigator', { value: mockNavigator, configurable: true, writable: true });

  return {
    scripts,
    sessionStore,
    setUrl: (href: string) => {
      currentUrl = new URL(href);
    },
    setTitle: (nextTitle: string) => {
      title = nextTitle;
    },
    setPrerendering: (val: boolean) => {
      prerendering = val;
      visibilityState = val ? 'prerender' : 'visible';
    },
    setUserAgent: (ua: string) => {
      userAgent = ua;
    },
    setWebdriver: (val: boolean) => {
      webdriver = val;
    },
    firePrerenderingChange: () => {
      prerendering = false;
      visibilityState = 'visible';
      const set = docListeners.get('prerenderingchange');
      if (!set) return;
      for (const entry of [...set]) {
        if (entry.once) set.delete(entry);
        entry.fn({} as Event);
      }
    },
    dispatchDocEvent: (type: string, event: unknown) => {
      const set = docListeners.get(type);
      if (!set) return;
      for (const entry of [...set]) {
        if (entry.once) set.delete(entry);
        entry.fn(event as Event);
      }
    },
    getDataLayerCalls: () => {
      const dl = mockWindow.dataLayer as unknown[] | undefined;
      if (!Array.isArray(dl)) return [];
      return dl.map((item) => Array.from(item as ArrayLike<unknown>));
    },
    restore: () => {
      resetAnalyticsState();
      Object.defineProperty(globalThis, 'window', { value: origWindow, configurable: true, writable: true });
      Object.defineProperty(globalThis, 'document', { value: origDocument, configurable: true, writable: true });
      Object.defineProperty(globalThis, 'navigator', { value: origNavigator, configurable: true, writable: true });
    },
  };
}

describe('GA4 + UET analytics tracker', () => {
  let env: MockEnv | null = null;

  afterEach(() => {
    env?.restore();
    env = null;
  });

  test('loads gtag.js once with send_page_view disabled and tracks SPA pageviews', () => {
    env = installBrowserMock('https://findadumpster.net/dumpster-rental/tx/dallas?size=20');
    expect(loadGa()).toBe(false);
    expect(trackPageView('/dumpster-rental/tx/dallas')).toBe(false);

    configureGa('G-1EZY6X8XCW');
    expect(loadGa()).toBe(true);
    expect(loadGa()).toBe(true);
    expect(env.scripts).toHaveLength(1);
    expect(env.scripts[0]).toMatchObject({
      tagName: 'SCRIPT',
      src: 'https://www.googletagmanager.com/gtag/js?id=G-1EZY6X8XCW',
      async: true,
    });

    expect(trackPageView('/dumpster-rental/tx/dallas')).toBe(true);

    env.setUrl('https://findadumpster.net/guides/dumpster-sizes');
    env.setTitle('Dumpster Size Guide | Find A Dumpster');
    expect(trackPageView('/guides/dumpster-sizes')).toBe(true);

    // Script is still injected only once across navigations
    expect(env.scripts).toHaveLength(1);

    const calls = env.getDataLayerCalls();
    expect(calls).toHaveLength(4);
    expect(calls[0][0]).toBe('js');
    expect(calls[0][1]).toBeInstanceOf(Date);
    expect(calls[1]).toEqual(['config', 'G-1EZY6X8XCW', { send_page_view: false }]);
    expect(calls[2]).toEqual([
      'event',
      'page_view',
      {
        page_location: 'https://findadumpster.net/dumpster-rental/tx/dallas?size=20',
        page_path: '/dumpster-rental/tx/dallas?size=20',
        page_title: 'Dallas Dumpster Rental | Find A Dumpster',
      },
    ]);
    expect(calls[3]).toEqual([
      'event',
      'page_view',
      {
        page_location: 'https://findadumpster.net/guides/dumpster-sizes',
        page_path: '/guides/dumpster-sizes',
        page_title: 'Dumpster Size Guide | Find A Dumpster',
      },
    ]);
  });

  test('blocks localhost, bots, and excluded paths (/admin, /unlock/*)', () => {
    expect(isLocalHostname('localhost')).toBe(true);
    expect(isLocalHostname('127.0.0.1')).toBe(true);
    expect(isLocalHostname('[::1]')).toBe(true);
    expect(isLocalHostname('findadumpster.net')).toBe(false);

    env = installBrowserMock('http://localhost:3000/');
    configureGa('G-1EZY6X8XCW');
    expect(loadGa()).toBe(false);
    expect(trackPageView('/')).toBe(false);
    expect(trackEvent('affiliate_click', { partner: 'angi' })).toBe(false);
    expect(env.scripts).toHaveLength(0);

    // Bots
    env.setUrl('https://findadumpster.net/');
    env.setUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)');
    expect(trackPageView('/')).toBe(false);
    env.setUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    );
    env.setWebdriver(true);
    expect(trackPageView('/')).toBe(false);
    env.setWebdriver(false);

    // Excluded paths
    env.setUrl('https://findadumpster.net/admin/monetization');
    expect(loadGa()).toBe(false);
    expect(trackPageView('/admin/monetization')).toBe(false);
    expect(trackEvent('affiliate_click', { partner: 'angi' })).toBe(false);

    env.setUrl('https://findadumpster.net/unlock/secret-lead-token');
    expect(loadGa()).toBe(false);
    expect(trackPageView('/unlock/secret-lead-token')).toBe(false);
    expect(env.scripts).toHaveLength(0);
  });

  test('defers GA4 page_view while prerendering and fires once activated', () => {
    env = installBrowserMock('https://findadumpster.net/sizes/20-yard');
    env.setTitle('20 Yard Dumpster | Find A Dumpster');
    env.setPrerendering(true);
    configureGa('G-1EZY6X8XCW');

    expect(trackPageView('/sizes/20-yard')).toBe(false);
    expect(trackEvent('visit_engaged', { signal: 'pointermove' })).toBe(false);
    expect(env.scripts).toHaveLength(0);

    env.firePrerenderingChange();
    expect(env.scripts).toHaveLength(1);
    const calls = env.getDataLayerCalls();
    expect(calls[calls.length - 1]).toEqual([
      'event',
      'page_view',
      {
        page_location: 'https://findadumpster.net/sizes/20-yard',
        page_path: '/sizes/20-yard',
        page_title: '20 Yard Dumpster | Find A Dumpster',
      },
    ]);
  });

  test('sanitizes event names and strips $-prefixed keys and undefined values', () => {
    expect(sanitizeGaEventName('$rageclick')).toBe('rage_click');
    expect(sanitizeGaEventName('lead_form_submit')).toBe('lead_form_submit');
    expect(sanitizeGaEventName('$custom-event!')).toBe('custom_event');

    env = installBrowserMock('https://findadumpster.net/sizes/20-yard');
    configureGa('G-1EZY6X8XCW');

    expect(
      trackEvent('$rageclick', {
        element: 'button',
        element_label: undefined,
        $pathname: '/sizes/20-yard',
        $lib: 'legacy',
        source_path: '/sizes/20-yard',
      }),
    ).toBe(true);

    const calls = env.getDataLayerCalls();
    const last = calls[calls.length - 1];
    expect(last).toEqual([
      'event',
      'rage_click',
      {
        element: 'button',
        source_path: '/sizes/20-yard',
      },
    ]);
  });

  test('tracks /go/* clicks once with full params and skips data-affiliate-tracked="1" anchors', () => {
    env = installBrowserMock('https://findadumpster.net/dumpster-rental/tx/dallas');
    configureGa('G-1EZY6X8XCW');
    configureMicrosoftUet('12345678');

    const cleanup = installAffiliateClickTracker();
    try {
      const goAnchor = {
        dataset: {} as Record<string, string>,
        getAttribute: (name: string) =>
          name === 'href'
            ? '/go/angi?src=city&city=Dallas&state=TX&size=20&slug=dallas-tx'
            : null,
      };
      env.dispatchDocEvent('click', {
        type: 'click',
        isTrusted: true,
        button: 0,
        target: { closest: () => goAnchor },
      });

      const trackedAmazonAnchor = {
        dataset: { affiliateTracked: '1' },
        getAttribute: (name: string) =>
          name === 'href' ? 'https://www.amazon.com/s?k=contractor+bags&tag=findadumpster-20' : null,
      };
      env.dispatchDocEvent('click', {
        type: 'click',
        isTrusted: true,
        button: 0,
        target: { closest: () => trackedAmazonAnchor },
      });

      const eventCalls = env
        .getDataLayerCalls()
        .filter((call) => call[0] === 'event' && call[1] === 'affiliate_click');
      expect(eventCalls).toHaveLength(1);
      expect(eventCalls[0]).toEqual([
        'event',
        'affiliate_click',
        {
          affiliate_network: 'cj',
          partner: 'angi',
          is_live_affiliate: true,
          placement: 'city',
          src: 'city',
          category: 'waste',
          city: 'Dallas',
          state: 'TX',
          size: '20',
          slug: 'dallas-tx',
          source_path: '/dumpster-rental/tx/dallas',
        },
      ]);

      const uetq = (window as unknown as { uetq?: unknown[] }).uetq;
      expect(uetq).toEqual([
        'event',
        'affiliate_click',
        { event_category: 'affiliate', event_label: 'angi' },
      ]);
    } finally {
      cleanup();
    }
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
