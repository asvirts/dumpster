import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  COLONY_WAVE,
  getColonyTargetsForGuide,
  WAVE_2_CITY_TARGETS,
} from './colony-links';
import { getSizeSpecBySlug } from './sizes';

function loadSeededCityKeys(): Set<string> {
  const seedDir = join(import.meta.dir, '..', '..', 'seed');
  const seedFiles = [
    'seed.sql',
    'add-all-states.sql',
    'expand-high-demand-cities-2026-12.sql',
  ];
  const keys = new Set<string>();
  const rowPattern =
    /\('city-[a-z0-9-]+',\s*'[^']+',\s*'[A-Z]{2}',\s*'([a-z0-9-]+)',\s*'([a-z]{2})'/g;

  for (const file of seedFiles) {
    const sql = readFileSync(join(seedDir, file), 'utf8');
    for (const match of sql.matchAll(rowPattern)) {
      const citySlug = match[1];
      const stateSlug = match[2];
      keys.add(`${stateSlug}/${citySlug}`);
    }
  }
  return keys;
}

describe('colony-links', () => {
  test('uses Wave 2 Q1 2027 identifier and only targets cities verified in seed SQL', () => {
    expect(COLONY_WAVE).toBe('wave-2-2027-q1');
    const seededCities = loadSeededCityKeys();
    expect(seededCities.size).toBeGreaterThanOrEqual(50);

    const seen = new Set<string>();
    for (const city of WAVE_2_CITY_TARGETS) {
      const match = city.href.match(/^\/dumpster-rental\/([a-z]{2})\/([a-z0-9-]+)$/);
      expect(match, `Invalid city href: ${city.href}`).not.toBeNull();
      const key = `${match![1]}/${match![2]}`;
      expect(seededCities.has(key), `City ${key} must exist in seed SQL`).toBe(true);
      expect(seen.has(city.href), `Duplicate city href: ${city.href}`).toBe(false);
      seen.add(city.href);
    }
  });

  test('returns 5 unique Wave 2 city links and 3 valid size links per guide', () => {
    const plan = getColonyTargetsForGuide('can-you-put-a-tv-in-a-dumpster');
    expect(plan.wave).toBe('wave-2-2027-q1');
    expect(plan.cities).toHaveLength(5);
    expect(plan.sizes).toHaveLength(3);

    const cityHrefs = new Set(plan.cities.map((c) => c.href));
    expect(cityHrefs.size).toBe(5);

    for (const city of plan.cities) {
      expect(city.href).toMatch(/^\/dumpster-rental\/[a-z]{2}\/[a-z0-9-]+$/);
      expect(city.anchor.length).toBeGreaterThan(10);
    }

    for (const size of plan.sizes) {
      expect(size.href).toMatch(/^\/sizes\/[0-9]+-yard$/);
      const slug = size.href.replace('/sizes/', '');
      expect(getSizeSpecBySlug(slug)).not.toBeNull();
    }
  });

  test('routes commercial guides to front-load size specs and heavy guides to 10-yard', () => {
    const commercial = getColonyTargetsForGuide('residential-vs-commercial');
    expect(commercial.sizes.map((s) => s.href)).toEqual([
      '/sizes/4-yard',
      '/sizes/6-yard',
      '/sizes/8-yard',
    ]);

    const heavy = getColonyTargetsForGuide('dumpster-weight-limits-and-overage-fees');
    expect(heavy.sizes[0]?.href).toBe('/sizes/10-yard');
  });

  test('covers every Wave 2 priority city across the live guide library', () => {
    const dir = join(import.meta.dir, '..', 'content', 'guides');
    const slugs = readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace(/\.md$/, ''));

    const hitCounts = new Map<string, number>();
    for (const slug of slugs) {
      const plan = getColonyTargetsForGuide(slug);
      for (const city of plan.cities) {
        hitCounts.set(city.href, (hitCounts.get(city.href) ?? 0) + 1);
      }
    }

    for (const target of WAVE_2_CITY_TARGETS) {
      expect(hitCounts.get(target.href) ?? 0).toBeGreaterThanOrEqual(4);
    }
  });
});
