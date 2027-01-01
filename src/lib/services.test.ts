import { describe, expect, test } from 'bun:test';
import { MATERIALS } from './constants';
import { getAllServiceSpecs, getServiceSpecBySlug, serviceSlugForMaterial } from './services';
import { getSizeSpecBySlug } from './sizes';

describe('services catalog', () => {
  test('includes all 9 core commercial, small/mini, use-case, debris, and same-day hubs', () => {
    const specs = getAllServiceSpecs();
    expect(specs.length).toBe(9);
    expect(getServiceSpecBySlug('same-day-dumpster-rental')?.shortLabel).toBe('Same-Day Delivery');
    expect(getServiceSpecBySlug('small-dumpster-rental')?.shortLabel).toBe('Small & Mini');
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

  test('serviceSlugForMaterial maps known materials only to valid /services/$slug routes', () => {
    expect(serviceSlugForMaterial('construction')).toBe('construction-dumpster-rental');
    expect(serviceSlugForMaterial('concrete')).toBe('concrete-dumpster-rental');
    expect(serviceSlugForMaterial('yard')).toBe('yard-waste-dumpster-rental');
    expect(serviceSlugForMaterial('roofing')).toBe('roofing-dumpster-rental');
    expect(serviceSlugForMaterial('household')).toBe('residential-dumpster-rental');
    expect(serviceSlugForMaterial(' CONCRETE ')).toBe('concrete-dumpster-rental');
    expect(serviceSlugForMaterial('mixed')).toBeNull();
    expect(serviceSlugForMaterial('unknown-debris')).toBeNull();

    for (const m of MATERIALS) {
      const slug = serviceSlugForMaterial(m.id);
      if (slug !== null) {
        expect(getServiceSpecBySlug(slug)).not.toBeNull();
      }
    }
  });
});
