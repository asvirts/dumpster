import { describe, expect, test } from 'bun:test';
import { getSizeSpecBySlug } from './sizes';
import {
  CONTAINER_WEIGHT_LIMITS,
  EMPTY_WEIGHT_INPUT,
  SHINGLE_WEIGHT_CHART,
  WEIGHT_CALCULATOR_PRESETS,
  calculateDumpsterWeight,
} from './weight-calculator';

describe('calculateDumpsterWeight', () => {
  test('calculates asphalt shingle weight across squares, types, and layers accurately', () => {
    const singleLayer = calculateDumpsterWeight({
      ...EMPTY_WEIGHT_INPUT,
      shingleSquares: 25,
      shingleType: 'architectural',
      shingleLayers: 1,
      selectedSizeSlug: '20-yard',
      overageRatePerTon: 75,
    });

    // 25 squares × 330 lbs = 8,250 lbs = 4.125 tons
    expect(singleLayer.hasDebris).toBe(true);
    expect(singleLayer.hasShingles).toBe(true);
    expect(singleLayer.totalPounds).toBe(8250);
    expect(singleLayer.totalTons).toBeCloseTo(4.125, 3);
    expect(singleLayer.selectedComparison.status).toBe('overage-risk');
    expect(singleLayer.selectedComparison.overageTons).toBeCloseTo(1.125, 3);
    expect(singleLayer.selectedComparison.estimatedOverageCost).toBe(84);

    const doubleLayer = calculateDumpsterWeight({
      ...EMPTY_WEIGHT_INPUT,
      shingleSquares: 25,
      shingleType: 'architectural',
      shingleLayers: 2,
      selectedSizeSlug: '20-yard',
    });
    expect(doubleLayer.totalPounds).toBe(16500);
    expect(doubleLayer.totalTons).toBeCloseTo(8.25, 3);
    expect(doubleLayer.selectedComparison.status).toBe('exceeds-road-limit');
    expect(doubleLayer.loadsNeeded).toBe(2);
  });

  test('calculates concrete slab weight and recommends 10-yard heavy-debris lowboy', () => {
    const slab = calculateDumpsterWeight({
      ...EMPTY_WEIGHT_INPUT,
      masonrySqFt: 400,
      masonryThicknessIn: 4,
      masonryType: 'concrete',
      selectedSizeSlug: '10-yard',
    });
    // 400 * (4/12) * 150 = 20,000 lbs = 10.0 tons
    expect(slab.totalPounds).toBeCloseTo(20000, 1);
    expect(slab.totalTons).toBeCloseTo(10, 2);
    expect(slab.hasHeavyInert).toBe(true);
    expect(slab.recommendedSizeSlug).toBe('10-yard');
    expect(slab.selectedComparison.status).toBe('within-limit');

    // Oversized 600 sq ft driveway exceeds 10-ton DOT limit -> requires 2 swaps
    const bigSlab = calculateDumpsterWeight({
      ...EMPTY_WEIGHT_INPUT,
      masonrySqFt: 600,
      masonryThicknessIn: 4,
      masonryType: 'concrete',
      selectedSizeSlug: '10-yard',
    });
    expect(bigSlab.totalTons).toBeCloseTo(15, 2);
    expect(bigSlab.loadsNeeded).toBe(2);
    expect(bigSlab.selectedComparison.status).toBe('exceeds-road-limit');
  });

  test('combines mixed remodel debris (drywall, lumber, household junk, yard waste)', () => {
    const mixed = calculateDumpsterWeight({
      ...EMPTY_WEIGHT_INPUT,
      drywallSheets: 40,
      drywallThickness: 'half',
      lumberYards: 4,
      lumberType: 'dry',
      householdYards: 5,
      yardWasteYards: 2,
      yardWasteType: 'brush',
      selectedSizeSlug: '20-yard',
    });
    // 40*54 (2160) + 4*450 (1800) + 5*350 (1750) + 2*400 (800) = 6510 lbs = 3.255 tons
    expect(mixed.totalPounds).toBe(6510);
    expect(mixed.totalTons).toBeCloseTo(3.255, 3);
    expect(mixed.breakdown.length).toBe(4);
    expect(mixed.selectedComparison.status).toBe('overage-risk');
  });

  test('returns empty safe state when all quantities are zero', () => {
    const empty = calculateDumpsterWeight(EMPTY_WEIGHT_INPUT);
    expect(empty.hasDebris).toBe(false);
    expect(empty.totalPounds).toBe(0);
    expect(empty.totalTons).toBe(0);
    expect(empty.breakdown).toEqual([]);
  });

  test('every container spec, preset, and chart row resolves to a valid SIZE_SPECS slug', () => {
    for (const c of CONTAINER_WEIGHT_LIMITS) {
      expect(getSizeSpecBySlug(c.slug)).not.toBeNull();
    }
    for (const p of WEIGHT_CALCULATOR_PRESETS) {
      const res = calculateDumpsterWeight(p.input);
      expect(res.hasDebris).toBe(true);
      expect(getSizeSpecBySlug(res.recommendedSizeSlug)).not.toBeNull();
    }
    for (const row of SHINGLE_WEIGHT_CHART) {
      expect(getSizeSpecBySlug(row.sizeSlug)).not.toBeNull();
    }
  });
});
