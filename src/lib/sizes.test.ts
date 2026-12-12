import { describe, expect, test } from 'bun:test';
import { getAllSizeSpecs, getSizeSpecBySlug, sizeSlugForYards } from './sizes';

describe('sizes catalog', () => {
  test('includes all 6 core residential/commercial roll-off sizes including 12-yard', () => {
    const specs = getAllSizeSpecs();
    expect(specs.map((s) => s.yards)).toEqual([10, 12, 15, 20, 30, 40]);
    expect(getSizeSpecBySlug('12-yard')?.yards).toBe(12);
    expect(getSizeSpecBySlug('12-YARD')?.yards).toBe(12);
    expect(getSizeSpecBySlug('99-yard')).toBeNull();
    expect(sizeSlugForYards(20)).toBe('20-yard');
  });

  test('every size spec has clean SERP metadata within length limits and valid FAQs', () => {
    for (const spec of getAllSizeSpecs()) {
      expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
      expect(spec.seoDescription.length).toBeGreaterThanOrEqual(120);
      expect(spec.seoDescription.length).toBeLessThanOrEqual(160);
      expect(spec.seoDescription.endsWith('…')).toBe(false);
      expect(spec.directAnswer.split(/\s+/).length).toBeGreaterThanOrEqual(35);
      expect(spec.faqs.length).toBeGreaterThanOrEqual(4);
      if (spec.sizeDownSlug) expect(getSizeSpecBySlug(spec.sizeDownSlug)).not.toBeNull();
      if (spec.sizeUpSlug) expect(getSizeSpecBySlug(spec.sizeUpSlug)).not.toBeNull();
    }
  });
});
