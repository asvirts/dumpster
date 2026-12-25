import { describe, expect, test } from 'bun:test';
import {
  ESTIMATOR_DENSITIES,
  ESTIMATOR_PROJECTS,
  ESTIMATOR_SCOPES,
  estimateDumpsterSize,
} from './size-estimator';
import { getSizeSpecBySlug } from './sizes';

describe('estimateDumpsterSize', () => {
  test('produces a valid SIZE_SPECS-backed recommendation for every project, scope, and density combination', () => {
    for (const project of ESTIMATOR_PROJECTS) {
      for (const scope of ESTIMATOR_SCOPES) {
        for (const density of ESTIMATOR_DENSITIES) {
          const res = estimateDumpsterSize({
            projectType: project.id,
            scope: scope.id,
            density: density.id,
          });
          expect(getSizeSpecBySlug(res.recommendedSlug)).not.toBeNull();
          if (res.stepUpSlug) {
            expect(getSizeSpecBySlug(res.stepUpSlug)).not.toBeNull();
          }
          expect(res.dimensions.length).toBeGreaterThan(0);
          expect(res.typicalPriceRange).toContain('$');
          expect(res.rationale.length).toBeGreaterThan(20);
        }
      }
    }
  });

  test('caps heavy concrete/brick/dirt loads at 10-yard lowboy containers with a DOT weight warning', () => {
    for (const scope of ESTIMATOR_SCOPES) {
      const res = estimateDumpsterSize({
        projectType: 'concrete',
        scope: scope.id,
        density: 'heavy',
      });
      expect(res.recommendedYards).toBe(10);
      expect(res.recommendedSlug).toBe('10-yard');
      expect(res.weightWarning).not.toBeNull();
    }
  });

  test('matches common residential scenarios accurately', () => {
    const garage = estimateDumpsterSize({
      projectType: 'cleanout',
      scope: 'small',
      density: 'light',
    });
    expect(garage.recommendedYards).toBe(10);

    const kitchen = estimateDumpsterSize({
      projectType: 'kitchen-bath',
      scope: 'medium',
      density: 'mixed',
    });
    expect(kitchen.recommendedYards).toBe(15);

    const roof = estimateDumpsterSize({
      projectType: 'roofing',
      scope: 'medium',
      density: 'heavy',
    });
    expect(roof.recommendedYards).toBe(20);
    expect(roof.weightWarning).not.toBeNull();

    const estate = estimateDumpsterSize({
      projectType: 'cleanout',
      scope: 'large',
      density: 'light',
    });
    expect(estate.recommendedYards).toBe(30);
  });
});
