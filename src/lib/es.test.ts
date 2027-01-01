import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPartnerGoPath, buildPartnerTargetUrl } from './affiliates';
import {
  englishPathFor,
  ES_CITIES,
  ES_DIRECTORY_PATH,
  esCityPath,
  esStatePath,
  getEsCity,
  getEsState,
  getEsStates,
  hreflangLinks,
  isSpanishPath,
  spanishPathFor,
} from './es';
import { parseGuideMarkdown } from './guides';
import { extractGoClickContext } from './go-guard';
import { pageSeoHead } from './seo';

const ES_DIR = join(import.meta.dir, '..', 'content', 'es');
const guides = readdirSync(ES_DIR)
  .filter((f) => f.endsWith('.md'))
  .map((f) => parseGuideMarkdown(f.replace(/\.md$/, ''), readFileSync(join(ES_DIR, f), 'utf8')));

describe('Spanish and English page pairs', () => {
  test('both sides of a pair emit the same hreflang set', () => {
    for (const c of ES_CITIES) {
      const en = `/dumpster-rental/${c.state}/${c.city}`;
      const es = esCityPath(c);
      expect(spanishPathFor(en)).toBe(es);
      expect(englishPathFor(es)).toBe(en);
      expect(hreflangLinks(en)).toEqual(hreflangLinks(es));
      expect(hreflangLinks(es).map((l) => l.hrefLang)).toEqual(['en', 'es', 'x-default']);
    }
    for (const s of getEsStates()) {
      const en = `/dumpster-rental/${s.state}`;
      const es = esStatePath(s.state);
      expect(spanishPathFor(en)).toBe(es);
      expect(englishPathFor(es)).toBe(en);
      expect(hreflangLinks(en)).toEqual(hreflangLinks(es));
    }
    expect(hreflangLinks('/')).toEqual(hreflangLinks('/es'));
    expect(hreflangLinks('/dumpster-rental')).toEqual(hreflangLinks(ES_DIRECTORY_PATH));
  });

  test('pages without a Spanish version emit none', () => {
    expect(hreflangLinks('/dumpster-rental/co')).toEqual([]);
    expect(hreflangLinks('/dumpster-rental/co/denver')).toEqual([]);
    expect(spanishPathFor('/guides/dumpster-permits-overview')).toBeNull();
  });

  test('noindex pages drop hreflang along with the canonical', () => {
    const head = pageSeoHead({
      path: '/es',
      title: 't',
      description: 'd',
      noIndex: true,
      alternates: hreflangLinks('/es'),
    });
    expect(head.links).toEqual([]);
  });

  test('isSpanishPath matches only the /es section', () => {
    expect(isSpanishPath('/es')).toBe(true);
    expect(isSpanishPath('/es/medidas-de-dompes')).toBe(true);
    expect(isSpanishPath('/es/renta-de-dompes')).toBe(true);
    expect(isSpanishPath('/estimates')).toBe(false);
  });

  test('getEsCity and getEsState ignore case and reject unlisted entries', () => {
    expect(getEsCity('TX', 'Houston')?.name).toBe('Houston');
    expect(getEsCity('co', 'denver')).toBeNull();
    expect(getEsState('TX')?.cities.map((c) => c.city)).toEqual(['houston', 'dallas']);
    expect(getEsState('co')).toBeNull();
  });
});

describe('Spanish guides', () => {
  test('every guide has an English pair and FAQ structured data', () => {
    expect(guides.length).toBe(3);
    for (const g of guides) {
      const en = englishPathFor(`/es/${g.slug}`);
      expect(en).not.toBeNull();
      const enFile = join(ES_DIR, '..', 'guides', `${en?.split('/').pop()}.md`);
      expect(existsSync(enFile)).toBe(true);
      expect(g.faqs.length).toBeGreaterThanOrEqual(3);
    }
  });

  test('links inside guides point at Spanish pages that exist', () => {
    for (const g of guides) {
      for (const [, href] of g.html.matchAll(/href="([^"]+)"/g)) {
        expect(englishPathFor(href)).not.toBeNull();
      }
    }
  });
});

describe('affiliate links from Spanish pages', () => {
  const env = { AFFILIATE_ANGI_URL: 'https://www.jdoqocy.com/click-101952308-17142837' };

  test('keep the publisher link and add an es_ sub-ID', () => {
    const path = buildPartnerGoPath('angi', {
      src: 'es_city',
      city: 'Los Angeles',
      state: 'CA',
      from: '/es/renta-de-dompes/ca/los-angeles',
    });
    const ctx = extractGoClickContext(`https://findadumpster.net${path}`);
    const target = buildPartnerTargetUrl('angi', env, ctx);
    expect(target.configured).toBe(true);
    expect(target.url).toBe(`${env.AFFILIATE_ANGI_URL}?sid=es_city_ca_los-angeles`);
  });
});
