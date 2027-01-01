import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildIndexNowPayload,
  buildKeyLocation,
  chunkIndexNowUrls,
  describeIndexNowStatus,
  extractSitemapUrls,
  INDEXNOW_ENDPOINT,
  isIndexablePath,
  isLocalOrNonHttpsSite,
  isValidIndexNowKey,
  mapChangedFilesToPaths,
  matchIndexNowKeyFileRequest,
  normalizeIndexNowUrls,
  submitIndexNow,
} from './indexnow';

const SAMPLE_KEY = 'f17702e8892d0bf4207595216a21f654';

describe('IndexNow key & config parity', () => {
  test('validates IndexNow key format rules', () => {
    expect(isValidIndexNowKey(SAMPLE_KEY)).toBe(true);
    expect(isValidIndexNowKey('abcd-1234')).toBe(true);
    expect(isValidIndexNowKey('short')).toBe(false);
    expect(isValidIndexNowKey('has_underscore_1234')).toBe(false);
    expect(isValidIndexNowKey('has space 12345678')).toBe(false);
    expect(isValidIndexNowKey('')).toBe(false);
    expect(isValidIndexNowKey(null)).toBe(false);
  });

  test('public/<key>.txt matches wrangler.jsonc INDEXNOW_KEY and _headers', () => {
    const root = join(import.meta.dir, '..', '..');
    const wranglerRaw = readFileSync(join(root, 'wrangler.jsonc'), 'utf8');
    const keyMatch = wranglerRaw.match(/"INDEXNOW_KEY"\s*:\s*"([^"]+)"/);
    expect(keyMatch).not.toBeNull();
    const configuredKey = keyMatch![1];
    expect(isValidIndexNowKey(configuredKey)).toBe(true);

    const keyFileContent = readFileSync(join(root, 'public', `${configuredKey}.txt`), 'utf8');
    expect(keyFileContent).toBe(configuredKey);

    const headersContent = readFileSync(join(root, 'public', '_headers'), 'utf8');
    expect(headersContent).toContain(`/${configuredKey}.txt`);
  });
});

describe('URL normalization & filtering', () => {
  test('normalizes relative and absolute URLs and strips disallowed or cross-host entries', () => {
    const urls = normalizeIndexNowUrls('https://findadumpster.net', [
      '/',
      '/dumpster-rental/tx/austin/',
      'https://findadumpster.net/dumpster-rental/tx/austin',
      'https://findadumpster.net/operator/red-dirt-roll-offs',
      'https://www.findadumpster.net/guides',
      'https://evil.example/dumpster-rental/tx/austin',
      'https://findadumpster.net/admin',
      'https://findadumpster.net/admin/operators',
      'https://findadumpster.net/go/angi',
      'https://findadumpster.net/api/track-call',
      'https://findadumpster.net/search',
      'https://findadumpster.net/search?q=austin',
      'https://findadumpster.net/compare',
      'https://findadumpster.net/dumpster-rental/tx/austin?utm_source=test',
      'https://findadumpster.net/robots.txt',
      'https://findadumpster.net/sitemap.xml',
      `https://findadumpster.net/${SAMPLE_KEY}.txt`,
      'not a url',
      '',
    ]);

    expect(urls).toEqual([
      'https://findadumpster.net/',
      'https://findadumpster.net/dumpster-rental/tx/austin',
      'https://findadumpster.net/operator/red-dirt-roll-offs',
    ]);
  });

  test('identifies indexable vs disallowed paths', () => {
    expect(isIndexablePath('/')).toBe(true);
    expect(isIndexablePath('/guides/dumpster-size-guide')).toBe(true);
    expect(isIndexablePath('/admin')).toBe(false);
    expect(isIndexablePath('/admin/indexnow')).toBe(false);
    expect(isIndexablePath('/go/angi')).toBe(false);
    expect(isIndexablePath('/search')).toBe(false);
    expect(isIndexablePath('/compare')).toBe(false);
    expect(isIndexablePath('/robots.txt')).toBe(false);
  });

  test('detects localhost and non-HTTPS sites', () => {
    expect(isLocalOrNonHttpsSite('https://findadumpster.net')).toBe(false);
    expect(isLocalOrNonHttpsSite('http://findadumpster.net')).toBe(true);
    expect(isLocalOrNonHttpsSite('https://localhost:3000')).toBe(true);
    expect(isLocalOrNonHttpsSite('http://127.0.0.1:8787')).toBe(true);
  });
});

describe('Key file Worker route handler', () => {
  test('serves exact key for GET and HEAD on /<key>.txt', async () => {
    const getRes = matchIndexNowKeyFileRequest(
      new Request(`https://findadumpster.net/${SAMPLE_KEY}.txt`, { method: 'GET' }),
      SAMPLE_KEY,
    );
    expect(getRes).not.toBeNull();
    expect(getRes!.status).toBe(200);
    expect(getRes!.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(await getRes!.text()).toBe(SAMPLE_KEY);

    const headRes = matchIndexNowKeyFileRequest(
      new Request(`https://findadumpster.net/${SAMPLE_KEY}.txt`, { method: 'HEAD' }),
      SAMPLE_KEY,
    );
    expect(headRes).not.toBeNull();
    expect(headRes!.status).toBe(200);
    expect(await headRes!.text()).toBe('');
  });

  test('ignores non-matching paths, POST requests, or invalid keys', () => {
    expect(
      matchIndexNowKeyFileRequest(
        new Request('https://findadumpster.net/other.txt'),
        SAMPLE_KEY,
      ),
    ).toBeNull();
    expect(
      matchIndexNowKeyFileRequest(
        new Request(`https://findadumpster.net/${SAMPLE_KEY}.txt`, { method: 'POST' }),
        SAMPLE_KEY,
      ),
    ).toBeNull();
    expect(
      matchIndexNowKeyFileRequest(
        new Request(`https://findadumpster.net/${SAMPLE_KEY}.txt`),
        'bad',
      ),
    ).toBeNull();
  });
});

describe('Sitemap XML extraction', () => {
  test('extracts <loc> entries while ignoring <image:loc> tags', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>https://findadumpster.net/</loc>
  </url>
  <url>
    <loc>https://findadumpster.net/guides/how-much-do-dumpster-rentals-cost</loc>
    <image:image>
      <image:loc>https://findadumpster.net/guides/how-much-do-dumpster-rentals-cost.jpg</image:loc>
    </image:image>
  </url>
</urlset>`;

    expect(extractSitemapUrls(xml)).toEqual([
      'https://findadumpster.net/',
      'https://findadumpster.net/guides/how-much-do-dumpster-rentals-cost',
    ]);
  });
});

describe('Batching, payload, and submission', () => {
  test('chunks large URL lists cleanly', () => {
    expect(chunkIndexNowUrls(['a', 'b', 'c', 'd', 'e'], 2)).toEqual([
      ['a', 'b'],
      ['c', 'd'],
      ['e'],
    ]);
  });

  test('builds spec-compliant payload', () => {
    const payload = buildIndexNowPayload({
      siteBaseUrl: 'https://findadumpster.net',
      key: SAMPLE_KEY,
      urls: ['https://findadumpster.net/'],
    });
    expect(payload).toEqual({
      host: 'findadumpster.net',
      key: SAMPLE_KEY,
      keyLocation: buildKeyLocation('https://findadumpster.net', SAMPLE_KEY),
      urlList: ['https://findadumpster.net/'],
    });
  });

  test('submits batched JSON POST requests and reports 200/202 as success', async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    const fakeFetch: typeof fetch = (async (input, init) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body ?? '{}')),
      });
      return new Response('', { status: calls.length === 1 ? 200 : 202 });
    }) as typeof fetch;

    const result = await submitIndexNow({
      siteBaseUrl: 'https://findadumpster.net',
      key: SAMPLE_KEY,
      urls: ['/', '/sizes', '/guides'],
      batchSize: 2,
      fetchImpl: fakeFetch,
    });

    expect(result.ok).toBe(true);
    expect(result.submittedCount).toBe(3);
    expect(result.endpoint).toBe(INDEXNOW_ENDPOINT);
    expect(result.batches.map((b) => b.status)).toEqual([200, 202]);
    expect(calls).toHaveLength(2);
    expect(calls[0].url).toBe(INDEXNOW_ENDPOINT);
    expect(calls[0].body).toEqual({
      host: 'findadumpster.net',
      key: SAMPLE_KEY,
      keyLocation: `https://findadumpster.net/${SAMPLE_KEY}.txt`,
      urlList: ['https://findadumpster.net/', 'https://findadumpster.net/sizes'],
    });
  });

  test('handles 403 key mismatch and skips localhost safely', async () => {
    const fakeFetch: typeof fetch = (async () =>
      new Response('Invalid key', { status: 403 })) as typeof fetch;

    const failed = await submitIndexNow({
      siteBaseUrl: 'https://findadumpster.net',
      key: SAMPLE_KEY,
      urls: ['/about'],
      fetchImpl: fakeFetch,
    });
    expect(failed.ok).toBe(false);
    expect(failed.submittedCount).toBe(0);
    expect(failed.batches[0].status).toBe(403);
    expect(describeIndexNowStatus(403).label).toBe('Key verification failed');

    const local = await submitIndexNow({
      siteBaseUrl: 'http://localhost:3000',
      key: SAMPLE_KEY,
      urls: ['/about'],
      fetchImpl: fakeFetch,
    });
    expect(local.ok).toBe(false);
    expect(local.batches).toHaveLength(0);
    expect(local.skippedReason).toContain('non-production');
  });
});

describe('mapChangedFilesToPaths', () => {
  test('maps changed guide and static route files to targeted canonical paths', () => {
    const mapped = mapChangedFilesToPaths([
      'src/content/guides/dumpster-size-guide.md',
      'src/routes/_public/about.tsx',
      'README.md',
    ]);
    expect(mapped.includeFullSitemap).toBe(false);
    expect(mapped.includeAllSizes).toBe(false);
    expect(mapped.includeAllServices).toBe(false);
    expect(mapped.paths).toEqual(['/guides/dumpster-size-guide', '/guides', '/', '/about']);
  });

  test('flags full sitemap when migrations, key files, or city/operator templates change', () => {
    expect(mapChangedFilesToPaths(['migrations/0009_more_cities.sql']).includeFullSitemap).toBe(true);
    expect(mapChangedFilesToPaths([`public/${SAMPLE_KEY}.txt`]).includeFullSitemap).toBe(true);
    expect(mapChangedFilesToPaths(['public/robots.txt']).includeFullSitemap).toBe(false);
  });

  test('maps calculator routes and components to canonical calculator paths', () => {
    const mapped = mapChangedFilesToPaths([
      'src/routes/_public/calculators.cubic-yard-calculator.tsx',
      'src/lib/weight-calculator.ts',
    ]);
    expect(mapped.includeFullSitemap).toBe(false);
    expect(mapped.paths).toEqual([
      '/calculators/cubic-yard-calculator',
      '/calculators',
      '/calculators/dumpster-weight-calculator',
    ]);
  });
});
