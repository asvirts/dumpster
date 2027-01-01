import { describe, expect, test } from 'bun:test';
import {
  CUBIC_FEET_PER_CUBIC_YARD,
  CUBIC_FEET_REFERENCE_TABLE,
  CUBIC_YARD_PRESETS,
  calculateCubicYards,
} from './cubic-yard-calculator';
import { getSizeSpecBySlug } from './sizes';

describe('calculateCubicYards', () => {
  test('converts 27 cubic feet (3 × 3 × 3 ft) to exactly 1 cubic yard', () => {
    const res = calculateCubicYards({
      unitMode: 'feet',
      length: 3,
      width: 3,
      height: 3,
    });
    expect(res.isValid).toBe(true);
    expect(res.cubicFeet).toBe(CUBIC_FEET_PER_CUBIC_YARD);
    expect(res.cubicYards).toBeCloseTo(1, 6);
    expect(res.recommendation.yards).toBe(10);
    expect(res.smallLoadNote).not.toBeNull();
  });

  test('converts 36 × 36 × 36 inches to exactly 1 cubic yard', () => {
    const res = calculateCubicYards({
      unitMode: 'inches',
      length: 36,
      width: 36,
      height: 36,
    });
    expect(res.isValid).toBe(true);
    expect(res.cubicFeet).toBeCloseTo(27, 6);
    expect(res.cubicYards).toBeCloseTo(1, 6);
  });

  test('calculates feet × feet × inches depth accurately for a 20×20 ft × 4 in concrete slab', () => {
    const res = calculateCubicYards({
      unitMode: 'feet-inches-depth',
      length: 20,
      width: 20,
      height: 4,
    });
    // (20 * 20 * 4) / 324 = 4.93827...
    expect(res.cubicYards).toBeCloseTo(400 / 81, 4);
    expect(res.cubicFeet).toBeCloseTo(400 / 3, 4);
    expect(res.recommendation.slug).toBe('10-yard');
  });

  test('supports quantity multiplier and recommends appropriate roll-off sizes up to multi-haul', () => {
    const med = calculateCubicYards({
      unitMode: 'feet',
      length: 12,
      width: 8,
      height: 5,
      quantity: 1,
    });
    // 480 cu ft = 17.78 cu yd -> 20-yard
    expect(med.cubicYards).toBeCloseTo(480 / 27, 4);
    expect(med.recommendation.yards).toBe(20);
    expect(med.recommendation.loadsNeeded).toBe(1);

    const large = calculateCubicYards({
      unitMode: 'feet',
      length: 20,
      width: 15,
      height: 5,
      quantity: 1,
    });
    // 1500 cu ft = 55.56 cu yd -> 2 × 40-yard loads
    expect(large.recommendation.yards).toBe(40);
    expect(large.recommendation.loadsNeeded).toBe(2);

    const doubled = calculateCubicYards({
      unitMode: 'feet',
      length: 10,
      width: 9,
      height: 3,
      quantity: 2,
    });
    expect(doubled.cubicYards).toBeCloseTo(20, 6);
  });

  test('handles zero or negative inputs gracefully without NaN', () => {
    const res = calculateCubicYards({
      unitMode: 'feet',
      length: -5,
      width: 10,
      height: 4,
    });
    expect(res.isValid).toBe(false);
    expect(res.cubicFeet).toBe(0);
    expect(res.cubicYards).toBe(0);
    expect(Number.isNaN(res.pickupLoads)).toBe(false);
  });

  test('every preset and reference table row maps to a valid SIZE_SPECS entry', () => {
    for (const preset of CUBIC_YARD_PRESETS) {
      const res = calculateCubicYards(preset.input);
      expect(res.isValid).toBe(true);
      expect(getSizeSpecBySlug(res.recommendation.slug)).not.toBeNull();
    }
    for (const row of CUBIC_FEET_REFERENCE_TABLE) {
      expect(row.cubicFeet / 27).toBeCloseTo(row.cubicYards, 4);
      expect(getSizeSpecBySlug(row.dumpsterSlug)).not.toBeNull();
    }
  });
});
