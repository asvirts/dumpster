import { describe, expect, test } from 'bun:test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  getColonyTargetsForGuide,
  WAVE_1_CITY_TARGETS,
} from './colony-links';
import { getSizeSpecBySlug } from './sizes';

describe('colony-links', () => {
  test('returns 5 unique Wave 1 city links and 3 valid size links per guide', () => {
    const plan = getColonyTargetsForGuide('can-you-put-a-tv-in-a-dumpster');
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

  test('covers every Wave 1 priority city across the live guide library', () => {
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

    for (const target of WAVE_1_CITY_TARGETS) {
      expect(hitCounts.get(target.href) ?? 0).toBeGreaterThanOrEqual(4);
    }
  });
});
