import { describe, expect, test } from 'bun:test';
import { canonicalRedirect } from './canonical-url';

describe('canonicalRedirect', () => {
  test('leaves canonical URLs alone', () => {
    expect(canonicalRedirect('https://findadumpster.net/', 'GET')).toBeNull();
    expect(canonicalRedirect('https://findadumpster.net/dumpster-rental/tx/houston?x=1', 'GET')).toBeNull();
    expect(canonicalRedirect('https://findadumpster.net/admin/operators/AbC123', 'GET')).toBeNull();
  });

  test('moves http to https', () => {
    expect(canonicalRedirect('http://findadumpster.net/guides', 'GET')).toBe('https://findadumpster.net/guides');
  });

  test('moves www and workers.dev hosts to the canonical host', () => {
    expect(canonicalRedirect('https://www.findadumpster.net/search?q=tx', 'GET')).toBe(
      'https://findadumpster.net/search?q=tx',
    );
    expect(canonicalRedirect('http://findadumpster.asvirts.workers.dev/operator/x', 'GET')).toBe(
      'https://findadumpster.net/operator/x',
    );
  });

  test('drops a trailing slash', () => {
    expect(canonicalRedirect('https://findadumpster.net/dumpster-rental/tx/houston/', 'GET')).toBe(
      'https://findadumpster.net/dumpster-rental/tx/houston',
    );
  });

  test('lowercases all public HTML paths in a single hop', () => {
    expect(canonicalRedirect('https://findadumpster.net/dumpster-rental/TX/Houston', 'GET')).toBe(
      'https://findadumpster.net/dumpster-rental/tx/houston',
    );
    expect(canonicalRedirect('https://findadumpster.net/Guides/Dumpster-Size-Guide', 'GET')).toBe(
      'https://findadumpster.net/guides/dumpster-size-guide',
    );
    expect(canonicalRedirect('https://findadumpster.net/Sizes/12-Yard/', 'GET')).toBe(
      'https://findadumpster.net/sizes/12-yard',
    );
    for (const [input, expected] of [
      ['/About', '/about'],
      ['/About/', '/about'],
      ['/Services', '/services'],
      ['/Services/Roofing-Dumpster/', '/services/roofing-dumpster'],
      ['/Guides', '/guides'],
      ['/Sizes', '/sizes'],
      ['/Privacy', '/privacy'],
      ['/Disclosure', '/disclosure'],
      ['/Terms', '/terms'],
      ['/Search', '/search'],
      ['/Compare', '/compare'],
      ['/ES/', '/es'],
    ]) {
      expect(canonicalRedirect(`https://findadumpster.net${input}`, 'GET')).toBe(
        `https://findadumpster.net${expected}`,
      );
    }
    expect(
      canonicalRedirect('http://www.findadumpster.net/About/?ref=TopNav&KeepCase=1', 'GET'),
    ).toBe('https://findadumpster.net/about?ref=TopNav&KeepCase=1');
    expect(canonicalRedirect('https://findadumpster.net/About/', 'HEAD')).toBe(
      'https://findadumpster.net/about',
    );
  });

  test('skips case-sensitive prefixes and file extensions', () => {
    for (const path of [
      '/admin',
      '/admin/operators/AbC123',
      '/api/TrackCall',
      '/go/Angi',
      '/assets/App-AbC123.js',
      '/_serverFn/AbC123',
      '/_server/AbC123',
      '/.vite/manifest.json',
      '/robots.txt',
      '/sitemap.xml',
      '/AbC123Def456.txt',
    ]) {
      expect(canonicalRedirect(`https://findadumpster.net${path}`, 'GET')).toBeNull();
    }
  });

  test('keeps localhost host and scheme', () => {
    expect(canonicalRedirect('http://localhost:8789/dumpster-rental/TX/Houston/', 'GET')).toBe(
      'http://localhost:8789/dumpster-rental/tx/houston',
    );
    expect(canonicalRedirect('http://localhost:8789/About/', 'GET')).toBe(
      'http://localhost:8789/about',
    );
    expect(canonicalRedirect('http://localhost:8789/', 'GET')).toBeNull();
  });

  test('never redirects form posts or non-GET/HEAD methods', () => {
    expect(canonicalRedirect('http://www.findadumpster.net/Operator/X/', 'POST')).toBeNull();
    expect(canonicalRedirect('https://findadumpster.net/About/', 'PUT')).toBeNull();
    expect(canonicalRedirect('https://findadumpster.net/About/', 'DELETE')).toBeNull();
  });
});
