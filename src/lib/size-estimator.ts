import { getSizeSpecBySlug } from './sizes';

export type EstimatorProjectType =
  | 'cleanout'
  | 'kitchen-bath'
  | 'roofing'
  | 'deck'
  | 'concrete'
  | 'construction';

export type EstimatorScope = 'small' | 'medium' | 'large';
export type EstimatorDensity = 'light' | 'mixed' | 'heavy';

export interface ProjectTypeOption {
  id: EstimatorProjectType;
  label: string;
  defaultDensity: EstimatorDensity;
  scopeHints: Record<EstimatorScope, string>;
}

export const ESTIMATOR_PROJECTS: readonly ProjectTypeOption[] = [
  {
    id: 'cleanout',
    label: 'Garage, basement, or home cleanout',
    defaultDensity: 'light',
    scopeHints: {
      small: '1-car garage, attic, or single-room declutter',
      medium: '2-car garage or 2–3 bedroom cleanout',
      large: 'Whole-house or estate cleanout (3+ bedrooms)',
    },
  },
  {
    id: 'kitchen-bath',
    label: 'Kitchen or bathroom remodel',
    defaultDensity: 'mixed',
    scopeHints: {
      small: 'Single bathroom tear-out or small flooring job',
      medium: 'Full kitchen cabinets, counters, drywall & tile',
      large: 'Kitchen + multiple baths or whole-floor remodel',
    },
  },
  {
    id: 'roofing',
    label: 'Roof tear-off (asphalt shingles)',
    defaultDensity: 'heavy',
    scopeHints: {
      small: 'Up to ~15 squares (1,500 sq ft, single layer)',
      medium: '16–25 squares (1,600–2,500 sq ft, single layer)',
      large: '26–35+ squares or double-layer tear-off',
    },
  },
  {
    id: 'deck',
    label: 'Deck, shed, or fence demolition',
    defaultDensity: 'mixed',
    scopeHints: {
      small: 'Small deck or porch (up to ~250 sq ft)',
      medium: 'Mid-size deck (250–450 sq ft) or full fence',
      large: 'Large multi-level deck (450+ sq ft) or detached shed',
    },
  },
  {
    id: 'concrete',
    label: 'Concrete, brick, asphalt, or dirt',
    defaultDensity: 'heavy',
    scopeHints: {
      small: 'Walkway, stoop, or patio slab (up to ~150 sq ft)',
      medium: 'Single-car driveway section (150–300 sq ft at 4 in)',
      large: 'Full 2-car driveway or heavy masonry tear-out (300+ sq ft)',
    },
  },
  {
    id: 'construction',
    label: 'Multi-room renovation or construction',
    defaultDensity: 'mixed',
    scopeHints: {
      small: 'Single-room gut, framing, or siding replacement',
      medium: 'Multi-room renovation or room addition',
      large: 'Whole-home gut, new build, or commercial demo',
    },
  },
] as const;

export const ESTIMATOR_SCOPES: readonly { id: EstimatorScope; label: string }[] = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
] as const;

export const ESTIMATOR_DENSITIES: readonly {
  id: EstimatorDensity;
  label: string;
  hint: string;
}[] = [
  { id: 'light', label: 'Light / bulky', hint: 'Furniture, household junk, brush, drywall' },
  { id: 'mixed', label: 'Mixed debris', hint: 'Lumber, cabinets, flooring, tile, siding' },
  { id: 'heavy', label: 'Heavy / dense', hint: 'Concrete, brick, dirt, multi-layer shingles' },
] as const;

export interface SizeEstimateInput {
  projectType: EstimatorProjectType;
  scope: EstimatorScope;
  density: EstimatorDensity;
}

export interface SizeEstimateResult {
  recommendedYards: 10 | 12 | 15 | 20 | 30 | 40;
  recommendedSlug: string;
  stepUpYards: number | null;
  stepUpSlug: string | null;
  estimatedVolumeRange: string;
  estimatedWeightRange: string;
  dimensions: string;
  pickupLoads: string;
  typicalPriceRange: string;
  weightAllowance: string;
  rationale: string;
  weightWarning: string | null;
}

type RawEstimate = {
  yards: 10 | 12 | 15 | 20 | 30 | 40;
  stepUp?: 15 | 20 | 30 | 40;
  volMin: number;
  volMax: number;
  tonsMin: number;
  tonsMax: number;
  rationale: string;
  weightWarning?: string;
};

function computeRawEstimate({ projectType, scope, density }: SizeEstimateInput): RawEstimate {
  // Concrete, brick, asphalt, or dirt are governed by DOT road-weight limits, not container volume.
  if (projectType === 'concrete') {
    if (scope === 'small') {
      return {
        yards: 10,
        volMin: 3,
        volMax: 6,
        tonsMin: 4,
        tonsMax: 7,
        rationale:
          'A 10-yard heavy-debris (lowboy) container keeps dense concrete, brick, or dirt under legal highway truck weight caps.',
        weightWarning:
          'Request a dedicated clean-load concrete/inert box (usually 10 yd max). Mixing trash with concrete cancels clean-load rates and triggers steep tonnage overages.',
      };
    }
    if (scope === 'medium') {
      return {
        yards: 10,
        volMin: 5,
        volMax: 9,
        tonsMin: 6,
        tonsMax: 10,
        rationale:
          'A 10-yard heavy-debris roll-off is the largest box most haulers safely lift when loaded with 4-inch broken concrete or dirt.',
        weightWarning:
          'Heavy inert loads hit the ~10-ton legal truck limit before a larger bin is even half full — ask local haulers about a flat-rate 10-yard clean concrete load.',
      };
    }
    return {
      yards: 10,
      volMin: 9,
      volMax: 16,
      tonsMin: 10,
      tonsMax: 18,
      rationale:
        'Full driveway or heavy masonry removals typically require two 10-yard heavy-debris swap loads rather than one oversized bin.',
      weightWarning:
        'Do not rent a 30- or 40-yard dumpster for concrete or dirt — haulers cannot legally transport an overloaded roll-off and will make you offload it by hand.',
    };
  }

  if (projectType === 'roofing') {
    if (scope === 'small') {
      return {
        yards: 10,
        stepUp: 15,
        volMin: 6,
        volMax: 10,
        tonsMin: 1.5,
        tonsMax: 2.5,
        rationale:
          'Up to 15 squares of single-layer asphalt shingles (~200–350 lbs/sq) fits comfortably inside a 10-yard roll-off.',
        weightWarning:
          density === 'heavy'
            ? 'Architectural or multi-layer shingles weigh 300–450+ lbs per square; confirm included tonnage (typically 2–3 tons) before booking.'
            : undefined,
      };
    }
    if (scope === 'medium') {
      return {
        yards: 20,
        volMin: 12,
        volMax: 18,
        tonsMin: 2.5,
        tonsMax: 4.5,
        rationale:
          'A 20-yard roll-off handles 16–25 squares of shingles plus underlayment and flashing without risking overfill.',
        weightWarning:
          'Confirm a 3- to 5-ton weight cap with your local hauler — architectural shingles can exceed a standard 2-ton residential allowance.',
      };
    }
    return {
      yards: 20,
      stepUp: 30,
      volMin: 18,
      volMax: 26,
      tonsMin: 4,
      tonsMax: 6.5,
      rationale:
        'Large or double-layer roof tear-offs are usually capped at 20-yard containers (or two swaps) to stay within road weight limits.',
      weightWarning:
        'Heavy multi-layer shingle tear-offs often hit 5–7 tons; ask haulers whether two 15/20-yard pulls or a heavy-roofing flat rate is cheaper than tonnage overages.',
    };
  }

  if (projectType === 'cleanout') {
    if (scope === 'small') {
      return {
        yards: density === 'light' ? 10 : 12,
        stepUp: 15,
        volMin: 6,
        volMax: 11,
        tonsMin: density === 'heavy' ? 2 : 1,
        tonsMax: density === 'heavy' ? 3.5 : 2,
        rationale:
          'Fits a single-car garage or room cleanout in almost any residential driveway (~3–4 pickup truck loads).',
        weightWarning:
          density === 'heavy'
            ? 'Dense items like books, tile, or scrap metal add weight fast — verify the included weight cap (typically 1–2 tons).'
            : undefined,
      };
    }
    if (scope === 'medium') {
      return {
        yards: density === 'heavy' ? 15 : 20,
        stepUp: density === 'heavy' ? 20 : 30,
        volMin: 13,
        volMax: 19,
        tonsMin: density === 'heavy' ? 2.5 : 1.5,
        tonsMax: density === 'heavy' ? 4.5 : 3,
        rationale:
          'Bulky furniture, boxes, and household goods fill smaller bins quickly; a 20-yard roll-off offers the lowest cost per cubic yard.',
        weightWarning:
          density === 'heavy'
            ? 'Dense materials in a mid-size cleanout can push past a 2-ton cap; ask haulers for a 3-ton allowance.'
            : undefined,
      };
    }
    return {
      yards: density === 'heavy' ? 20 : 30,
      stepUp: density === 'heavy' ? 30 : 40,
      volMin: 22,
      volMax: 30,
      tonsMin: density === 'heavy' ? 4 : 2.5,
      tonsMax: density === 'heavy' ? 6.5 : 4.5,
      rationale:
        'Whole-house and estate cleanouts produce bulky furniture volume that fits cleanly in a 30-yard container in a single haul.',
      weightWarning:
        density === 'heavy'
          ? 'Keep dense rubble under half-fill or step down to a 20-yard container to avoid exceeding 4–5 ton limits.'
          : undefined,
    };
  }

  if (projectType === 'kitchen-bath') {
    if (scope === 'small') {
      return {
        yards: 10,
        stepUp: 15,
        volMin: 5,
        volMax: 9,
        tonsMin: 1.5,
        tonsMax: 2.5,
        rationale:
          'A 10-yard container easily holds vanity cabinets, tile, tub/shower surround, and drywall from a bathroom remodel.',
        weightWarning:
          density === 'heavy'
            ? 'Cast-iron tubs, mortar beds, and ceramic tile are heavy — confirm a 2-ton minimum allowance.'
            : undefined,
      };
    }
    if (scope === 'medium') {
      return {
        yards: 15,
        stepUp: 20,
        volMin: 11,
        volMax: 16,
        tonsMin: 2,
        tonsMax: 3.5,
        rationale:
          'A 15-yard dumpster fits full kitchen cabinets, countertops, drywall, and flooring with low 4-foot walls for easy loading.',
        weightWarning:
          density === 'heavy'
            ? 'Granite/quartz slabs and tile flooring can push weight toward 3–4 tons; check your hauler’s included tonnage.'
            : undefined,
      };
    }
    return {
      yards: 20,
      stepUp: 30,
      volMin: 16,
      volMax: 22,
      tonsMin: 2.5,
      tonsMax: 4.5,
      rationale:
        'Multi-room kitchen and bath tear-outs benefit from a 20-yard bin so cabinets, flooring, and drywall fit in one pull.',
      weightWarning:
        density === 'heavy'
          ? 'Heavy tile and stone counters add tonnage quickly — confirm 3–4 tons included on your quote.'
          : undefined,
    };
  }

  if (projectType === 'deck') {
    if (scope === 'small') {
      return {
        yards: 10,
        stepUp: 15,
        volMin: 6,
        volMax: 10,
        tonsMin: 1.5,
        tonsMax: 2.5,
        rationale:
          'Deck boards and framing up to ~250 sq ft pack cleanly into a 10-yard roll-off when cut to length.',
      };
    }
    if (scope === 'medium') {
      return {
        yards: 15,
        stepUp: 20,
        volMin: 11,
        volMax: 16,
        tonsMin: 2,
        tonsMax: 3.5,
        rationale:
          'A 15-yard bin handles 250–450 sq ft of pressure-treated lumber, railings, and posts without forcing a second haul.',
        weightWarning:
          density === 'heavy'
            ? 'Composite decking and concrete footings weigh far more than cedar — ask if concrete footings must stay separate.'
            : undefined,
      };
    }
    return {
      yards: 20,
      stepUp: 30,
      volMin: 16,
      volMax: 22,
      tonsMin: 3,
      tonsMax: 5,
      rationale:
        'Large multi-level decks or composite teardowns fit well in a 20-yard roll-off while staying driveway-friendly.',
      weightWarning:
        density === 'heavy'
          ? 'Wet pressure-treated joists, composite boards, and pier blocks can exceed 3 tons — verify tonnage allowance upfront.'
          : undefined,
    };
  }

  // Multi-room renovation or construction
  if (scope === 'small') {
    return {
      yards: 20,
      stepUp: 30,
      volMin: 14,
      volMax: 20,
      tonsMin: 2.5,
      tonsMax: 4,
      rationale:
        'A 20-yard container handles framing lumber, drywall, siding, and flooring for single-room or exterior construction jobs.',
    };
  }
  if (scope === 'medium') {
    return {
      yards: density === 'heavy' ? 20 : 30,
      stepUp: density === 'heavy' ? 30 : 40,
      volMin: 22,
      volMax: 30,
      tonsMin: density === 'heavy' ? 4 : 3,
      tonsMax: density === 'heavy' ? 6 : 5,
      rationale:
        'A 30-yard roll-off gives contractors and remodelers enough capacity for multi-room demolition and framing scrap.',
      weightWarning:
        density === 'heavy'
          ? 'For heavy masonry or plaster demo, a 20-yard box avoids overweight charges better than a tall 30-yard container.'
          : undefined,
    };
  }
  return {
    yards: density === 'heavy' ? 30 : 40,
    volMin: 30,
    volMax: 40,
    tonsMin: 4,
    tonsMax: 7,
    rationale:
      'Whole-home guts, major additions, and commercial build-outs need a 40-yard roll-off (or 30-yard for dense demo) to minimize haul swaps.',
    weightWarning:
      density === 'heavy'
        ? 'Keep heavy plaster, masonry, or roofing separate — even a 40-yard container is capped by DOT highway weight limits (~5–8 tons).'
        : undefined,
  };
}

export function estimateDumpsterSize(input: SizeEstimateInput): SizeEstimateResult {
  const raw = computeRawEstimate(input);
  const recommendedSlug = `${raw.yards}-yard`;
  const spec = getSizeSpecBySlug(recommendedSlug);
  const stepUpSlug = raw.stepUp ? `${raw.stepUp}-yard` : null;

  return {
    recommendedYards: raw.yards,
    recommendedSlug,
    stepUpYards: raw.stepUp ?? null,
    stepUpSlug,
    estimatedVolumeRange: `${raw.volMin}–${raw.volMax} cu yd`,
    estimatedWeightRange: `${raw.tonsMin}–${raw.tonsMax} tons`,
    dimensions: spec?.dimensions ?? `${raw.yards}-yard roll-off`,
    pickupLoads: spec?.pickupLoads ?? `~${Math.round(raw.yards / 3)} pickup loads`,
    typicalPriceRange: spec?.typicalPriceRange ?? '$300–$650',
    weightAllowance: spec?.weightAllowance ?? '2–4 tons included',
    rationale: raw.rationale,
    weightWarning: raw.weightWarning ?? null,
  };
}
