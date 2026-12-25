import { describe, expect, test } from 'bun:test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  ANGI_CATEGORY_CATALOG,
  ANGI_CATEGORY_ORDER,
  ANGI_CJ_PUBLISHER_ID,
  ANGI_WASTE_REMOVAL_CJ_URL,
  PARTNER_QUOTE_PROJECT_PILLS,
  extractCjLinkId,
  getDefaultProjectCategories,
  getProjectCategoriesForGuide,
  getProjectCategoriesForMaterials,
  getProjectCategoriesForService,
  getProjectCategoriesForSize,
  isAngiCategoryId,
} from './angi-links';
import { SERVICE_SPECS } from './services';
import { SIZE_SPECS } from './sizes';

const OFFICIAL_CJ_HOSTS = new Set([
  'www.jdoqocy.com',
  'www.anrdoezrs.net',
  'www.tkqlhce.com',
  'www.kqzyfj.com',
  'www.dpbolvw.net',
]);

describe('angi-links catalog', () => {
  test('every catalog entry uses an official CJ click URL with publisher PID and unique link ID', () => {
    const entries = Object.values(ANGI_CATEGORY_CATALOG);
    expect(ANGI_CJ_PUBLISHER_ID).toBe('101952308');
    expect(ANGI_WASTE_REMOVAL_CJ_URL).toBe(
      'https://www.jdoqocy.com/click-101952308-17142837',
    );
    expect(entries.length).toBe(ANGI_CATEGORY_ORDER.length);
    expect(ANGI_CATEGORY_CATALOG.waste.clickUrl).toBe(ANGI_WASTE_REMOVAL_CJ_URL);

    const seenLinkIds = new Set<string>();
    for (const entry of entries) {
      const parsed = new URL(entry.clickUrl);
      expect(parsed.protocol).toBe('https:');
      expect(OFFICIAL_CJ_HOSTS.has(parsed.hostname)).toBe(true);
      expect(parsed.pathname).toBe(`/click-${ANGI_CJ_PUBLISHER_ID}-${entry.cjLinkId}`);
      expect(extractCjLinkId(entry.clickUrl)).toBe(entry.cjLinkId);
      expect(seenLinkIds.has(entry.cjLinkId)).toBe(false);
      seenLinkIds.add(entry.cjLinkId);
    }
  });

  test('public labels, CTAs, badges, and blurbs do not expose partner brand names', () => {
    const forbidden = /\b(angi|homeadvisor|thumbtack|bark|loadup)\b|got[-\s]?junk/i;
    for (const entry of Object.values(ANGI_CATEGORY_CATALOG)) {
      expect(entry.publicLabel).not.toMatch(forbidden);
      expect(entry.ctaLabel).not.toMatch(forbidden);
      expect(entry.badge).not.toMatch(forbidden);
      expect(entry.blurb).not.toMatch(forbidden);
    }
  });

  test('validates Angi category allowlist safely', () => {
    expect(isAngiCategoryId('waste')).toBe(true);
    expect(isAngiCategoryId('roofing')).toBe(true);
    expect(isAngiCategoryId('decks')).toBe(true);
    expect(isAngiCategoryId('tree')).toBe(true);
    expect(isAngiCategoryId('concrete')).toBe(true);
    expect(isAngiCategoryId('siding')).toBe(true);
    expect(isAngiCategoryId('asbestos_mold')).toBe(true);
    expect(isAngiCategoryId('unknown')).toBe(false);
    expect(isAngiCategoryId('__proto__')).toBe(false);
    expect(isAngiCategoryId(undefined)).toBe(false);
  });

  test('maps every service, size, and guide to relevant deduplicated project pros', () => {
    for (const svc of SERVICE_SPECS) {
      const cats = getProjectCategoriesForService(svc.slug);
      expect(cats.length).toBeGreaterThanOrEqual(3);
      expect(new Set(cats.map((c) => c.id)).size).toBe(cats.length);
    }

    for (const size of SIZE_SPECS) {
      const cats = getProjectCategoriesForSize(size.slug);
      expect(cats.length).toBeGreaterThanOrEqual(3);
      expect(new Set(cats.map((c) => c.id)).size).toBe(cats.length);
    }

    const guideFiles = readdirSync(join(import.meta.dir, '../content/guides')).filter((f) =>
      f.endsWith('.md'),
    );
    expect(guideFiles.length).toBeGreaterThan(0);
    for (const file of guideFiles) {
      const slug = file.replace(/\.md$/, '');
      const cats = getProjectCategoriesForGuide(slug);
      expect(cats.length).toBeGreaterThanOrEqual(3);
      expect(new Set(cats.map((c) => c.id)).size).toBe(cats.length);
    }
  });

  test('maps materials and defaults cleanly', () => {
    expect(getProjectCategoriesForMaterials(['roofing']).map((c) => c.id)).toEqual([
      'roofing',
      'siding',
      'gutters',
    ]);
    expect(getProjectCategoriesForMaterials(['concrete']).map((c) => c.id)).toEqual([
      'paving',
      'foundations',
      'concrete',
    ]);
    expect(getProjectCategoriesForMaterials(['yard']).map((c) => c.id)).toEqual([
      'fences',
      'tree',
      'landscaping',
    ]);
    expect(getDefaultProjectCategories(6)).toHaveLength(6);
    expect(extractCjLinkId('https://example.com/no-match')).toBeNull();
    expect(
      extractCjLinkId('https://www.tkqlhce.com/click-101952308-12343503-1783646658000'),
    ).toBe('12343503');
    expect(
      extractCjLinkId(
        'https://www.tkqlhce.com/click-101952308-12337172-1783646681000?sid=guide_warranty',
      ),
    ).toBe('12337172');
  });

  test('maps the 5 commercial renovation/cleanout project guides to high-EPC Angi categories', () => {
    expect(getProjectCategoriesForGuide('roof-tear-off-dumpster-size').map((c) => c.id)).toEqual([
      'roofing',
      'siding',
      'gutters',
    ]);
    expect(getProjectCategoriesForGuide('deck-demolition-dumpster-cost').map((c) => c.id)).toEqual([
      'decks',
      'paving',
      'painting',
      'fences',
    ]);
    expect(
      getProjectCategoriesForGuide('concrete-driveway-removal-dumpster-guide').map((c) => c.id),
    ).toEqual(['paving', 'concrete', 'foundations']);
    expect(
      getProjectCategoriesForGuide('estate-cleanout-dumpster-vs-junk-removal').map((c) => c.id),
    ).toEqual(['moving', 'cleaning', 'painting', 'waste']);
    expect(getProjectCategoriesForGuide('kitchen-remodel-dumpster-size').map((c) => c.id)).toEqual([
      'cabinetry',
      'painting',
      'siding',
      'plumbing',
    ]);
  });

  test('PARTNER_QUOTE_PROJECT_PILLS exposes 6 high-EPC brand-neutral Angi categories', () => {
    expect(PARTNER_QUOTE_PROJECT_PILLS.map((p) => p.cat)).toEqual([
      'roofing',
      'decks',
      'siding',
      'cabinetry',
      'paving',
      'cleaning',
    ]);
    const forbidden = /\b(angi|homeadvisor|thumbtack|bark|loadup)\b|got[-\s]?junk/i;
    for (const pill of PARTNER_QUOTE_PROJECT_PILLS) {
      expect(isAngiCategoryId(pill.cat)).toBe(true);
      expect(ANGI_CATEGORY_CATALOG[pill.cat].cjLinkId).toMatch(/^\d+$/);
      expect(pill.label).not.toMatch(forbidden);
    }
  });
});
