import { describe, expect, test } from 'bun:test';
import { buildPartnerTargetUrl } from './affiliates';
import {
  BLOCKED_UA_TOKENS,
  acceptsHtml,
  buildGoConfirmationHtml,
  buildGoConfirmationResponse,
  evaluateGoRequest,
  handleGuardedGoRequest,
  isBotOrAutomatedUserAgent,
  isPrefetchRequest,
  isSameOriginUrl,
  type GuardedGoDeps,
} from './go-guard';

const DESKTOP_CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MOBILE_SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const CUBOT_ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 13; CUBOT NOTE 40) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const HTML_ACCEPT =
  'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8';

const TEST_ENV = {
  AFFILIATE_ANGI_URL: 'https://www.jdoqocy.com/click-101952308-17142837',
  AFFILIATE_CHOICE_HOME_WARRANTY_URL:
    'https://www.tkqlhce.com/click-101952308-12343503-1783646658000',
};

function makeSpyDeps() {
  let resolveCalls = 0;
  let logCalls = 0;
  const loggedPayloads: Array<{ partner: string; url: string; src?: string; cat?: string }> = [];

  const deps: GuardedGoDeps = {
    resolveRedirect: (partner, ctx) => {
      resolveCalls += 1;
      return buildPartnerTargetUrl(partner, TEST_ENV, ctx);
    },
    logClick: async (partner, ctx, redirect) => {
      logCalls += 1;
      loggedPayloads.push({
        partner,
        url: redirect.url,
        src: ctx.src,
        cat: redirect.category,
      });
    },
  };

  return {
    deps,
    getResolveCalls: () => resolveCalls,
    getLogCalls: () => logCalls,
    loggedPayloads,
  };
}

function makeRequest(
  url: string,
  init: { method?: string; headers?: Record<string, string> } = {},
): Request {
  return new Request(url, {
    method: init.method ?? 'GET',
    headers: init.headers,
  });
}

describe('go-guard helpers', () => {
  test('isPrefetchRequest detects Purpose, Sec-Purpose, and X-Moz prefetch/prerender/preview headers', () => {
    expect(isPrefetchRequest(new Headers({ Purpose: 'prefetch' }))).toBe(true);
    expect(isPrefetchRequest(new Headers({ Purpose: 'preview' }))).toBe(true);
    expect(isPrefetchRequest(new Headers({ 'Sec-Purpose': 'prefetch' }))).toBe(true);
    expect(isPrefetchRequest(new Headers({ 'Sec-Purpose': 'prefetch;prerender' }))).toBe(true);
    expect(isPrefetchRequest(new Headers({ 'Sec-Purpose': 'prerender' }))).toBe(true);
    expect(isPrefetchRequest(new Headers({ 'X-Moz': 'prefetch' }))).toBe(true);
    expect(isPrefetchRequest(new Headers({ 'X-Moz': 'Live-Preview' }))).toBe(true);
    expect(isPrefetchRequest(new Headers())).toBe(false);
    expect(isPrefetchRequest(new Headers({ 'Sec-Purpose': 'navigate' }))).toBe(false);
  });

  test('isBotOrAutomatedUserAgent blocks empty UAs and all known crawler/client/headless tokens', () => {
    expect(isBotOrAutomatedUserAgent(null)).toBe(true);
    expect(isBotOrAutomatedUserAgent('')).toBe(true);
    expect(isBotOrAutomatedUserAgent('   ')).toBe(true);

    for (const token of BLOCKED_UA_TOKENS) {
      expect(isBotOrAutomatedUserAgent(`Mozilla/5.0 (${token})`)).toBe(true);
      expect(isBotOrAutomatedUserAgent(`Mozilla/5.0 (${token.toUpperCase()})`)).toBe(true);
    }

    // Specific real-world bot/scraper UAs
    expect(isBotOrAutomatedUserAgent('meta-webindexer/1.1 (+https://developers.facebook.com)')).toBe(
      true,
    );
    expect(
      isBotOrAutomatedUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15',
      ),
    ).toBe(true);
    expect(isBotOrAutomatedUserAgent('curl/8.5.0')).toBe(true);
    expect(isBotOrAutomatedUserAgent('Wget/1.21.4')).toBe(true);
    expect(isBotOrAutomatedUserAgent('python-requests/2.31.0')).toBe(true);
    expect(isBotOrAutomatedUserAgent('Go-http-client/2.0')).toBe(true);
    expect(isBotOrAutomatedUserAgent('Mozilla/5.0 HeadlessChrome/131.0.0.0')).toBe(true);

    // Real browsers and phone models containing "bot" (e.g. Cubot) must NOT be blocked
    expect(isBotOrAutomatedUserAgent(DESKTOP_CHROME_UA)).toBe(false);
    expect(isBotOrAutomatedUserAgent(MOBILE_SAFARI_UA)).toBe(false);
    expect(isBotOrAutomatedUserAgent(CUBOT_ANDROID_UA)).toBe(false);
  });

  test('acceptsHtml validates explicit HTML Accept headers and rejects wildcards/JSON/q=0', () => {
    expect(acceptsHtml(HTML_ACCEPT)).toBe(true);
    expect(acceptsHtml('text/html')).toBe(true);
    expect(acceptsHtml('application/xhtml+xml;q=0.9')).toBe(true);
    expect(acceptsHtml('TEXT/HTML; charset=utf-8')).toBe(true);

    expect(acceptsHtml(null)).toBe(false);
    expect(acceptsHtml('')).toBe(false);
    expect(acceptsHtml('*/*')).toBe(false);
    expect(acceptsHtml('application/json')).toBe(false);
    expect(acceptsHtml('application/json, text/plain, */*')).toBe(false);
    expect(acceptsHtml('image/avif,image/webp,*/*')).toBe(false);
    expect(acceptsHtml('text/html;q=0, application/json')).toBe(false);
  });

  test('isSameOriginUrl enforces strict origin equality', () => {
    expect(
      isSameOriginUrl('https://findadumpster.net/dumpster-rental/tx/austin', 'https://findadumpster.net'),
    ).toBe(true);
    expect(isSameOriginUrl('https://findadumpster.net', 'https://findadumpster.net')).toBe(true);
    expect(
      isSameOriginUrl('https://findadumpster.net.evil.com/go/angi', 'https://findadumpster.net'),
    ).toBe(false);
    expect(isSameOriginUrl('http://findadumpster.net/foo', 'https://findadumpster.net')).toBe(false);
    expect(isSameOriginUrl('https://evil.example/foo', 'https://findadumpster.net')).toBe(false);
    expect(isSameOriginUrl('null', 'https://findadumpster.net')).toBe(false);
    expect(isSameOriginUrl('not-a-url', 'https://findadumpster.net')).toBe(false);
    expect(isSameOriginUrl(null, 'https://findadumpster.net')).toBe(false);
  });
});

describe('handleGuardedGoRequest', () => {
  test('HEAD requests return 405 with Allow, noindex, and no-store without logging or redirecting', async () => {
    const spy = makeSpyDeps();
    const res = await handleGuardedGoRequest(
      makeRequest('https://findadumpster.net/go/angi?src=city', {
        method: 'HEAD',
        headers: {
          'User-Agent': DESKTOP_CHROME_UA,
          Accept: HTML_ACCEPT,
          'Sec-Fetch-User': '?1',
          'Sec-Fetch-Site': 'same-origin',
        },
      }),
      'angi',
      spy.deps,
    );

    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('GET, POST');
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(res.headers.get('Cache-Control')).toBe('no-store, no-cache, must-revalidate');
    expect(res.headers.get('Location')).toBeNull();
    expect(await res.text()).toBe('');
    expect(spy.getResolveCalls()).toBe(0);
    expect(spy.getLogCalls()).toBe(0);
  });

  test('prefetch/prerender/preview GET requests return 204 without logging or redirecting', async () => {
    for (const headers of [
      { 'User-Agent': DESKTOP_CHROME_UA, Purpose: 'prefetch', Accept: '*/*' },
      { 'User-Agent': DESKTOP_CHROME_UA, 'Sec-Purpose': 'prefetch;prerender', Accept: HTML_ACCEPT },
      { 'User-Agent': DESKTOP_CHROME_UA, 'X-Moz': 'prefetch', Accept: HTML_ACCEPT },
      { 'User-Agent': DESKTOP_CHROME_UA, Purpose: 'preview', Accept: HTML_ACCEPT },
    ]) {
      const spy = makeSpyDeps();
      const res = await handleGuardedGoRequest(
        makeRequest('https://findadumpster.net/go/angi?src=city', { headers }),
        'angi',
        spy.deps,
      );
      expect(res.status).toBe(204);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
      expect(res.headers.get('Cache-Control')).toBe('no-store, no-cache, must-revalidate');
      expect(res.headers.get('Location')).toBeNull();
      expect(spy.getResolveCalls()).toBe(0);
      expect(spy.getLogCalls()).toBe(0);
    }
  });

  test('blocks empty UA, bot/crawler/client UAs, bad Sec-Fetch-Dest/Mode, and non-HTML Accept with 403', async () => {
    const blockedCases: Array<Record<string, string>> = [
      // Empty / missing UA
      { Accept: HTML_ACCEPT, 'Sec-Fetch-User': '?1' },
      { 'User-Agent': '   ', Accept: HTML_ACCEPT, 'Sec-Fetch-User': '?1' },
      // Crawlers & HTTP clients
      { 'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)', Accept: HTML_ACCEPT },
      { 'User-Agent': 'meta-externalagent/1.1', Accept: HTML_ACCEPT },
      { 'User-Agent': 'curl/8.5.0', Accept: HTML_ACCEPT },
      { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X)', Accept: HTML_ACCEPT },
      // Non-document Sec-Fetch-Dest
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-User': '?1',
      },
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'iframe',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-User': '?1',
      },
      // Non-navigate Sec-Fetch-Mode
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-User': '?1',
      },
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'no-cors',
        'Sec-Fetch-User': '?1',
      },
      // Non-HTML Accept
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: '*/*',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-User': '?1',
      },
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: 'application/json',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-User': '?1',
      },
      {
        'User-Agent': DESKTOP_CHROME_UA,
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-User': '?1',
      },
    ];

    for (const headers of blockedCases) {
      const spy = makeSpyDeps();
      const res = await handleGuardedGoRequest(
        makeRequest('https://findadumpster.net/go/angi?src=city&city=Austin&state=TX', { headers }),
        'angi',
        spy.deps,
      );
      expect(res.status).toBe(403);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
      expect(res.headers.get('Cache-Control')).toBe('no-store, no-cache, must-revalidate');
      expect(res.headers.get('Location')).toBeNull();
      expect(spy.getResolveCalls()).toBe(0);
      expect(spy.getLogCalls()).toBe(0);
    }
  });

  test('never redirects a GET, even with the headers of a real browser click', async () => {
    const forgedClickHeaderSets: Array<Record<string, string>> = [
      // Modern browser click (same-origin + Sec-Fetch-User: ?1)
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'same-origin',
        'Sec-Fetch-User': '?1',
        Referer: 'https://findadumpster.net/dumpster-rental/tx/austin',
      },
      // Sec-Fetch-User: ?1 with Sec-Fetch-Site: none
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
      },
      // Sec-Fetch-User: ?1 with Sec-Fetch-Site absent
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-User': '?1',
      },
      // Older browser without Sec-Fetch-* but with same-origin Referer
      {
        'User-Agent': CUBOT_ANDROID_UA,
        Accept: HTML_ACCEPT,
        Referer: 'https://findadumpster.net/dumpster-rental/tx/austin',
      },
      // Safari sending Sec-Fetch-Site: same-origin + Referer without Sec-Fetch-User
      {
        'User-Agent': MOBILE_SAFARI_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'same-origin',
        Referer: 'https://findadumpster.net/dumpster-rental/tx/austin',
      },
    ];

    for (const headers of forgedClickHeaderSets) {
      const spy = makeSpyDeps();
      const res = await handleGuardedGoRequest(
        makeRequest('https://findadumpster.net/go/angi?src=city&city=Austin&state=TX', { headers }),
        'angi',
        spy.deps,
      );

      expect(res.status).toBe(200);
      expect(res.headers.get('Location')).toBeNull();
      expect(spy.getResolveCalls()).toBe(0);
      expect(spy.getLogCalls()).toBe(0);
    }
  });

  test('unverified direct GET returns brand-neutral 200 POST confirmation page without logging or leaking CJ URLs', async () => {
    const unverifiedCases: Array<Record<string, string>> = [
      // Spoofed Chrome scraper with no Sec-Fetch-User and no Referer
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
      },
      // Plain browser UA + HTML Accept with no Sec-Fetch-User and no Referer
      {
        'User-Agent': MOBILE_SAFARI_UA,
        Accept: HTML_ACCEPT,
      },
      // Cross-site link click even with Sec-Fetch-User: ?1
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'cross-site',
        'Sec-Fetch-User': '?1',
        Referer: 'https://external.example/page',
      },
      // Contradictory Sec-Fetch-Site: cross-site with forged same-origin Referer
      {
        'User-Agent': DESKTOP_CHROME_UA,
        Accept: HTML_ACCEPT,
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'cross-site',
        Referer: 'https://findadumpster.net/dumpster-rental/tx/austin',
      },
    ];

    for (const headers of unverifiedCases) {
      const spy = makeSpyDeps();
      const res = await handleGuardedGoRequest(
        makeRequest(
          'https://findadumpster.net/go/angi?src=service_pros&cat=roofing&slug=roofing-dumpster-rental&from=%2Fservices%2Froofing-dumpster-rental',
          { headers },
        ),
        'angi',
        spy.deps,
      );

      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
      expect(res.headers.get('Cache-Control')).toBe('no-store, no-cache, must-revalidate');
      expect(res.headers.get('Referrer-Policy')).toBe('no-referrer-when-downgrade');
      expect(res.headers.get('Location')).toBeNull();
      // Chromium enforces form-action on cross-origin 303 redirect targets, so omit form-action
      expect(res.headers.get('Content-Security-Policy')).not.toContain('form-action');

      const html = await res.text();
      expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
      expect(html).toContain('<form method="POST" action="/go/angi?src=service_pros&amp;cat=roofing&amp;slug=roofing-dumpster-rental&amp;from=%2Fservices%2Froofing-dumpster-rental">');
      expect(html).toContain('Continue to Free Quotes →');
      expect(html).toContain('href="/services/roofing-dumpster-rental"');

      // Never leaks CJ domains, link IDs, PIDs, or external destination URLs anywhere in HTML
      expect(html).not.toMatch(
        /jdoqocy|anrdoezrs|tkqlhce|kqzyfj|dpbolvw|101952308|17142826|17142837|https?:\/\//i,
      );
      // Visible text copy (outside the internal /go/$partner form action) is strictly brand-neutral
      const visibleText = html.replace(/<[^>]+>/g, ' ');
      expect(visibleText).not.toMatch(/\b(angi|homeadvisor|thumbtack|bark|loadup)\b|got[-\s]?junk/i);
      expect(spy.getResolveCalls()).toBe(0);
      expect(spy.getLogCalls()).toBe(0);
    }
  });

  test('confirmation HTML escapes query values and rejects unsafe back links', () => {
    const html = buildGoConfirmationHtml(
      '/go/angi?src=test&city=%22%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E',
      'javascript:alert(1)',
    );
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('href="/"');

    const goBackHtml = buildGoConfirmationHtml('/go/angi', '/go/angi');
    expect(goBackHtml).toContain('href="/"');

    const res = buildGoConfirmationResponse('/go/angi', '//evil.example');
    expect(res.status).toBe(200);
  });

  test('POST logs click and returns 303 See Other when UA is valid and same-origin is verified', async () => {
    const validPostHeaderSets: Array<Record<string, string>> = [
      // Full browser form submit
      {
        'User-Agent': DESKTOP_CHROME_UA,
        'Sec-Fetch-Site': 'same-origin',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Dest': 'document',
        Origin: 'https://findadumpster.net',
        Referer: 'https://findadumpster.net/go/angi?src=city',
      },
      // Only Sec-Fetch-Site: same-origin
      {
        'User-Agent': DESKTOP_CHROME_UA,
        'Sec-Fetch-Site': 'same-origin',
      },
      // Older browser: same-origin Origin only
      {
        'User-Agent': CUBOT_ANDROID_UA,
        Origin: 'https://findadumpster.net',
      },
      // Older browser: same-origin Referer only
      {
        'User-Agent': MOBILE_SAFARI_UA,
        Referer: 'https://findadumpster.net/go/angi?src=city',
      },
    ];

    for (const headers of validPostHeaderSets) {
      const spy = makeSpyDeps();
      const res = await handleGuardedGoRequest(
        makeRequest(
          'https://findadumpster.net/go/angi?src=service_pros&cat=roofing&slug=roofing-dumpster-rental',
          { method: 'POST', headers },
        ),
        'angi',
        spy.deps,
      );

      expect(res.status).toBe(303);
      expect(res.headers.get('Location')).toBe(
        'https://www.anrdoezrs.net/click-101952308-17142826?sid=service_pros_roofing_roofing-dumpster-rental',
      );
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
      expect(res.headers.get('Cache-Control')).toBe('no-store, no-cache, must-revalidate');
      expect(res.headers.get('Referrer-Policy')).toBe('no-referrer-when-downgrade');
      expect(spy.getResolveCalls()).toBe(1);
      expect(spy.getLogCalls()).toBe(1);
    }
  });

  test('POST rejects bots, empty UAs, missing same-origin signals, and cross-origin requests with 403', async () => {
    const rejectedPostHeaderSets: Array<Record<string, string>> = [
      // Missing UA
      { 'Sec-Fetch-Site': 'same-origin', Origin: 'https://findadumpster.net' },
      // Bot UA even with same-origin headers
      {
        'User-Agent': 'curl/8.5.0',
        'Sec-Fetch-Site': 'same-origin',
        Origin: 'https://findadumpster.net',
      },
      {
        'User-Agent': 'python-requests/2.31.0',
        Origin: 'https://findadumpster.net',
        Referer: 'https://findadumpster.net/go/angi',
      },
      // Missing all same-origin headers
      { 'User-Agent': DESKTOP_CHROME_UA },
      // Cross-site Sec-Fetch-Site
      { 'User-Agent': DESKTOP_CHROME_UA, 'Sec-Fetch-Site': 'cross-site' },
      // Same-site subdomain is not same-origin
      { 'User-Agent': DESKTOP_CHROME_UA, 'Sec-Fetch-Site': 'same-site' },
      // Cross-origin Origin / null Origin / prefix-spoofed Origin
      { 'User-Agent': DESKTOP_CHROME_UA, Origin: 'https://evil.example' },
      { 'User-Agent': DESKTOP_CHROME_UA, Origin: 'null' },
      { 'User-Agent': DESKTOP_CHROME_UA, Origin: 'https://findadumpster.net.evil.com' },
      // Cross-origin Referer
      { 'User-Agent': DESKTOP_CHROME_UA, Referer: 'https://evil.example/go/angi' },
      // Contradictory headers (Sec-Fetch-Site says same-origin, Origin says evil)
      {
        'User-Agent': DESKTOP_CHROME_UA,
        'Sec-Fetch-Site': 'same-origin',
        Origin: 'https://evil.example',
      },
      // Non-document scripted fetch POST
      {
        'User-Agent': DESKTOP_CHROME_UA,
        'Sec-Fetch-Site': 'same-origin',
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
      },
    ];

    for (const headers of rejectedPostHeaderSets) {
      const spy = makeSpyDeps();
      const res = await handleGuardedGoRequest(
        makeRequest('https://findadumpster.net/go/angi?src=city', { method: 'POST', headers }),
        'angi',
        spy.deps,
      );

      expect(res.status).toBe(403);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
      expect(res.headers.get('Cache-Control')).toBe('no-store, no-cache, must-revalidate');
      expect(res.headers.get('Location')).toBeNull();
      expect(spy.getResolveCalls()).toBe(0);
      expect(spy.getLogCalls()).toBe(0);
    }
  });

  test('unknown partner returns 404 on GET/POST without logging, and unsupported methods return 405', async () => {
    const spy = makeSpyDeps();
    const get404 = await handleGuardedGoRequest(
      makeRequest('https://findadumpster.net/go/not-a-partner', {
        headers: { 'User-Agent': DESKTOP_CHROME_UA, Accept: HTML_ACCEPT, 'Sec-Fetch-User': '?1' },
      }),
      'not-a-partner',
      spy.deps,
    );
    expect(get404.status).toBe(404);
    expect(get404.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');

    const post404 = await handleGuardedGoRequest(
      makeRequest('https://findadumpster.net/go/not-a-partner', {
        method: 'POST',
        headers: { 'User-Agent': DESKTOP_CHROME_UA, Origin: 'https://findadumpster.net' },
      }),
      'not-a-partner',
      spy.deps,
    );
    expect(post404.status).toBe(404);

    expect(
      evaluateGoRequest(makeRequest('https://findadumpster.net/go/angi', { method: 'PUT' })),
    ).toEqual({
      action: 'method_not_allowed',
      status: 405,
      reason: 'method_not_allowed',
    });

    expect(spy.getResolveCalls()).toBe(0);
    expect(spy.getLogCalls()).toBe(0);
  });

  test('guards and routes /go/choice-home-warranty with CJ sid and linkId tracking', async () => {
    const spy = makeSpyDeps();
    const res = await handleGuardedGoRequest(
      makeRequest(
        'https://findadumpster.net/go/choice-home-warranty?src=guide_warranty&slug=kitchen-remodel-dumpster-size&from=%2Fguides%2Fkitchen-remodel-dumpster-size',
        {
          method: 'POST',
          headers: {
            'User-Agent': DESKTOP_CHROME_UA,
            Accept: HTML_ACCEPT,
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'same-origin',
            'Sec-Fetch-User': '?1',
            Referer: 'https://findadumpster.net/guides/kitchen-remodel-dumpster-size',
          },
        },
      ),
      'choice-home-warranty',
      spy.deps,
    );

    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe(
      'https://www.tkqlhce.com/click-101952308-12343503-1783646658000?sid=guide_warranty_kitchen-remodel-dumpster-size',
    );
    expect(spy.getLogCalls()).toBe(1);
    expect(spy.loggedPayloads[0]).toEqual({
      partner: 'choice-home-warranty',
      url: 'https://www.tkqlhce.com/click-101952308-12343503-1783646658000?sid=guide_warranty_kitchen-remodel-dumpster-size',
      src: 'guide_warranty',
      cat: 'avoid-repairs',
    });

    // Unverified direct GET serves brand-neutral confirmation without logging or leaking CJ URL
    const directRes = await handleGuardedGoRequest(
      makeRequest('https://findadumpster.net/go/choice-home-warranty?src=guide_warranty', {
        headers: {
          'User-Agent': DESKTOP_CHROME_UA,
          Accept: HTML_ACCEPT,
        },
      }),
      'choice-home-warranty',
      spy.deps,
    );
    expect(directRes.status).toBe(200);
    const html = await directRes.text();
    expect(html).toContain('action="/go/choice-home-warranty?src=guide_warranty"');
    expect(html).not.toContain('tkqlhce.com');
    expect(spy.getLogCalls()).toBe(1);
  });

  test('prefixes subId with paid_<campaign>_ when fad_attr paid search cookie is present on POST', async () => {
    const spy = makeSpyDeps();
    const attr = encodeURIComponent(
      JSON.stringify({
        msclkid: 'clk_paid_99',
        utm_source: 'bing',
        utm_medium: 'cpc',
        utm_campaign: 'dumpster-20yd',
      }),
    );

    const res = await handleGuardedGoRequest(
      makeRequest(
        'https://findadumpster.net/go/angi?src=size_hero&size=20&from=%2Fsizes%2F20-yard',
        {
          method: 'POST',
          headers: {
            'User-Agent': DESKTOP_CHROME_UA,
            Accept: HTML_ACCEPT,
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'same-origin',
            Origin: 'https://findadumpster.net',
            Referer: 'https://findadumpster.net/sizes/20-yard',
            Cookie: `fad_attr=${attr}`,
          },
        },
      ),
      'angi',
      spy.deps,
    );

    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toContain('sid=paid_dumpster-20yd_size_hero_20yd');
    expect(spy.getLogCalls()).toBe(1);
  });
});
