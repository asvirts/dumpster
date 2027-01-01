import { getSizeSpecBySlug, type DumpsterSizeSpec } from './sizes';

export type CubicYardUnitMode = 'feet' | 'inches' | 'feet-inches-depth';

export interface CubicYardInput {
  unitMode: CubicYardUnitMode;
  length: number;
  width: number;
  height: number;
  quantity?: number;
}

export interface CubicYardPreset {
  id: string;
  label: string;
  hint: string;
  input: CubicYardInput;
}

export const CUBIC_YARD_PRESETS: readonly CubicYardPreset[] = [
  {
    id: 'garage-pile',
    label: 'Garage cleanout pile',
    hint: '10 ft × 8 ft × 4 ft',
    input: { unitMode: 'feet', length: 10, width: 8, height: 4, quantity: 1 },
  },
  {
    id: 'deck-teardown',
    label: 'Deck tear-out debris',
    hint: '16 ft × 10 ft × 3 ft',
    input: { unitMode: 'feet', length: 16, width: 10, height: 3, quantity: 1 },
  },
  {
    id: 'concrete-slab',
    label: '2-car concrete slab',
    hint: '20 ft × 20 ft × 4 in',
    input: { unitMode: 'feet-inches-depth', length: 20, width: 20, height: 4, quantity: 1 },
  },
  {
    id: 'mulch-soil',
    label: 'Topsoil / mulch area',
    hint: '30 ft × 12 ft × 4 in',
    input: { unitMode: 'feet-inches-depth', length: 30, width: 12, height: 4, quantity: 1 },
  },
] as const;

export interface CubicYardRecommendation {
  yards: 10 | 12 | 15 | 20 | 30 | 40;
  slug: string;
  label: string;
  dimensions: string;
  typicalPriceRange: string;
  weightAllowance: string;
  pickupLoads: string;
  loadsNeeded: number;
  stepUpYards: number | null;
  stepUpSlug: string | null;
  rationale: string;
}

export interface CubicYardResult {
  isValid: boolean;
  cubicFeet: number;
  cubicYards: number;
  cubicInches: number;
  pickupLoads: number;
  trashBags: number;
  recommendation: CubicYardRecommendation;
  smallLoadNote: string | null;
  heavyMaterialNote: string;
}

/** Standard conversion constants: 1 cubic yard = 3 ft × 3 ft × 3 ft = 27 cubic feet. */
export const CUBIC_FEET_PER_CUBIC_YARD = 27;
export const CUBIC_INCHES_PER_CUBIC_FOOT = 1728;
export const CUBIC_INCHES_PER_CUBIC_YARD = 46_656;
/** Matches sizes.ts equivalents (10 yd ≈ 3 full-size pickup truck beds, 20 yd ≈ 6 beds). */
export const CUBIC_YARDS_PER_PICKUP_LOAD = 10 / 3;
/** Matches sizes.ts equivalents (~50–60 33-gallon trash bags per 10 cubic yards). */
export const TRASH_BAGS_PER_CUBIC_YARD = 5.5;

function sanitizePositive(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return val;
}

function pickRollOffSize(cubicYards: number): {
  yards: 10 | 12 | 15 | 20 | 30 | 40;
  loadsNeeded: number;
  stepUpYards: number | null;
  rationale: string;
} {
  if (cubicYards <= 10) {
    return {
      yards: 10,
      loadsNeeded: 1,
      stepUpYards: cubicYards > 7.5 ? 12 : 15,
      rationale:
        'A 10-yard roll-off is the most compact temporary residential container (~3 pickup loads) and fits almost any single-car driveway.',
    };
  }
  if (cubicYards <= 12) {
    return {
      yards: 12,
      loadsNeeded: 1,
      stepUpYards: 15,
      rationale:
        'A 12-yard container keeps a short driveway footprint while adding 20% more headroom than a 10-yard box. If local haulers do not stock 12-yard bins, a 15-yard usually costs $25–$60 more.',
    };
  }
  if (cubicYards <= 15) {
    return {
      yards: 15,
      loadsNeeded: 1,
      stepUpYards: 20,
      rationale:
        'A 15-yard roll-off handles 12–15 cubic yards of remodel or cleanout debris cleanly with low 4-foot walls for hand loading.',
    };
  }
  if (cubicYards <= 20) {
    return {
      yards: 20,
      loadsNeeded: 1,
      stepUpYards: 30,
      rationale:
        'A 20-yard dumpster is the #1 residential size, giving the lowest cost per cubic yard for multi-room cleanouts, decks, and roof tear-offs.',
    };
  }
  if (cubicYards <= 30) {
    return {
      yards: 30,
      loadsNeeded: 1,
      stepUpYards: 40,
      rationale:
        'A 30-yard high-wall roll-off handles 20–30 cubic yards of bulky framing, furniture, or estate cleanout debris in a single haul.',
    };
  }
  if (cubicYards <= 40) {
    return {
      yards: 40,
      loadsNeeded: 1,
      stepUpYards: null,
      rationale:
        'A 40-yard container is the largest standard roll-off, built for whole-home guts, major renovations, and commercial construction sites.',
    };
  }

  const loadsNeeded = Math.ceil(cubicYards / 40);
  return {
    yards: 40,
    loadsNeeded,
    stepUpYards: null,
    rationale: `At ${cubicYards.toFixed(1)} cubic yards, plan on roughly ${loadsNeeded} × 40-yard haul-and-swap loads (or ${Math.ceil(cubicYards / 30)} × 30-yard swaps if driveway space or debris weight is tight).`,
  };
}

function buildRecommendation(cubicYards: number): CubicYardRecommendation {
  const picked = pickRollOffSize(cubicYards);
  const slug = `${picked.yards}-yard`;
  const spec: DumpsterSizeSpec | null = getSizeSpecBySlug(slug);

  return {
    yards: picked.yards,
    slug,
    label: spec?.label ?? `${picked.yards} Yard Dumpster`,
    dimensions: spec?.dimensions ?? `${picked.yards}-yard roll-off`,
    typicalPriceRange: spec?.typicalPriceRange ?? '$300–$650',
    weightAllowance: spec?.weightAllowance ?? '2–4 tons included',
    pickupLoads: spec?.pickupLoads ?? `~${Math.round(picked.yards / CUBIC_YARDS_PER_PICKUP_LOAD)} pickup truck loads`,
    loadsNeeded: picked.loadsNeeded,
    stepUpYards: picked.stepUpYards,
    stepUpSlug: picked.stepUpYards ? `${picked.stepUpYards}-yard` : null,
    rationale: picked.rationale,
  };
}

export function calculateCubicYards(input: CubicYardInput): CubicYardResult {
  const length = sanitizePositive(input.length);
  const width = sanitizePositive(input.width);
  const height = sanitizePositive(input.height);
  const quantity = Math.max(1, Math.floor(sanitizePositive(input.quantity ?? 1) || 1));

  let cubicFeet = 0;
  if (input.unitMode === 'feet') {
    cubicFeet = length * width * height * quantity;
  } else if (input.unitMode === 'inches') {
    cubicFeet = ((length * width * height) / CUBIC_INCHES_PER_CUBIC_FOOT) * quantity;
  } else {
    // feet-inches-depth: L (ft) × W (ft) × Depth (in) ÷ 12
    cubicFeet = length * width * (height / 12) * quantity;
  }

  const cubicYards = cubicFeet / CUBIC_FEET_PER_CUBIC_YARD;
  const cubicInches = cubicFeet * CUBIC_INCHES_PER_CUBIC_FOOT;
  const pickupLoads = cubicYards / CUBIC_YARDS_PER_PICKUP_LOAD;
  const trashBags = Math.round(cubicYards * TRASH_BAGS_PER_CUBIC_YARD);
  const isValid = cubicFeet > 0;

  const recommendation = buildRecommendation(cubicYards);

  const smallLoadNote =
    isValid && cubicYards <= 4
      ? 'For light cleanouts under 3–4 cubic yards, compare a small/mini dumpster rental, a 3-yard Bagster bag, or single-load junk removal before booking a 10-yard roll-off.'
      : null;

  const heavyMaterialNote =
    'Volume is only half the equation: dense concrete, brick, asphalt, or dirt weighs 2,000–4,050 lbs per cubic yard and must stay in a dedicated 10-yard heavy-debris box to meet DOT highway limits.';

  return {
    isValid,
    cubicFeet,
    cubicYards,
    cubicInches,
    pickupLoads,
    trashBags,
    recommendation,
    smallLoadNote,
    heavyMaterialNote,
  };
}

export interface CubicFeetConversionRow {
  cubicFeet: number;
  cubicYards: number;
  pickupLoads: string;
  dumpsterSlug: string;
  dumpsterLabel: string;
}

export const CUBIC_FEET_REFERENCE_TABLE: readonly CubicFeetConversionRow[] = [
  { cubicFeet: 27, cubicYards: 1, pickupLoads: '~0.3 loads', dumpsterSlug: '10-yard', dumpsterLabel: 'Small / 10-yd min' },
  { cubicFeet: 108, cubicYards: 4, pickupLoads: '~1.2 loads', dumpsterSlug: '10-yard', dumpsterLabel: '10-yard roll-off' },
  { cubicFeet: 270, cubicYards: 10, pickupLoads: '~3 loads', dumpsterSlug: '10-yard', dumpsterLabel: '10-yard roll-off' },
  { cubicFeet: 324, cubicYards: 12, pickupLoads: '~3.6 loads', dumpsterSlug: '12-yard', dumpsterLabel: '12-yard roll-off' },
  { cubicFeet: 405, cubicYards: 15, pickupLoads: '~4.5 loads', dumpsterSlug: '15-yard', dumpsterLabel: '15-yard roll-off' },
  { cubicFeet: 540, cubicYards: 20, pickupLoads: '~6 loads', dumpsterSlug: '20-yard', dumpsterLabel: '20-yard roll-off' },
  { cubicFeet: 810, cubicYards: 30, pickupLoads: '~9 loads', dumpsterSlug: '30-yard', dumpsterLabel: '30-yard roll-off' },
  { cubicFeet: 1080, cubicYards: 40, pickupLoads: '~12 loads', dumpsterSlug: '40-yard', dumpsterLabel: '40-yard roll-off' },
] as const;
