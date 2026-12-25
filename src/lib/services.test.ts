import { describe, expect, test } from 'bun:test';
import { getAllServiceSpecs, getServiceSpecBySlug } from './services';
import { getSizeSpecBySlug } from './sizes';

describe('services catalog', () => {
  test('includes all 8 core commercial, use-case, debris, and same-day hubs', () => {
    const specs = getAllServiceSpecs();
    expect(specs.length).toBe(8);
    expect(getServiceSpecBySlug('same-day-dumpster-rental')?.shortLabel).toBe('Same-Day Delivery');
    expect(getServiceSpecBySlug('CONCRETE-DUMPSTER-RENTAL')?.slug).toBe('concrete-dumpster-rental');
    expect(getServiceSpecBySlug('unknown-service')).toBeNull();
  });

  test('every service spec has valid SERP lengths, recommended size slugs, and FAQs', () => {
    for (const spec of getAllServiceSpecs()) {
      expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
      expect(spec.seoDescription.length).toBeGreaterThanOrEqual(120);
      expect(spec.seoDescription.length).toBeLessThanOrEqual(160);
      expect(spec.seoDescription.endsWith('…')).toBe(false);
      expect(spec.directAnswer.split(/\s+/).length).toBeGreaterThanOrEqual(35);
      expect(spec.recommendedSizeSlugs.length).toBeGreaterThanOrEqual(3);
      for (const sizeSlug of spec.recommendedSizeSlugs) {
        expect(getSizeSpecBySlug(sizeSlug)).not.toBeNull();
      }
      expect(spec.faqs.length).toBeGreaterThanOrEqual(4);
      expect(JSON.stringify(spec)).not.toContain('2026');
    }
  });
});
