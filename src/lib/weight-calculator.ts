import { getSizeSpecBySlug } from './sizes';

export type ShingleType = '3-tab' | 'architectural' | 'luxury';
export type MasonryType = 'concrete' | 'asphalt' | 'brick';
export type DrywallThickness = 'half' | 'five-eighths';
export type LumberType = 'dry' | 'treated-composite';
export type YardWasteType = 'brush' | 'sod-dirt';

export type RollOffSizeSlug = '10-yard' | '12-yard' | '15-yard' | '20-yard' | '30-yard' | '40-yard';

export interface WeightCalculatorInput {
  /** Roofing squares (1 square = 100 sq ft of roof area). */
  shingleSquares: number;
  shingleType: ShingleType;
  shingleLayers: 1 | 2 | 3;

  /** Concrete / asphalt / brick area (sq ft) and slab thickness (inches). */
  masonrySqFt: number;
  masonryThicknessIn: number;
  masonryType: MasonryType;

  /** Number of standard 4×8 ft drywall sheets. */
  drywallSheets: number;
  drywallThickness: DrywallThickness;

  /** Loose cubic yards of framing lumber or deck wood. */
  lumberYards: number;
  lumberType: LumberType;

  /** Loose cubic yards of household junk & furniture. */
  householdYards: number;

  /** Loose cubic yards of yard waste (brush/limbs or heavy sod/dirt). */
  yardWasteYards: number;
  yardWasteType: YardWasteType;

  /** Selected roll-off container to compare weight allowance against. */
  selectedSizeSlug: RollOffSizeSlug;

  /** Local landfill overage fee per ton above included allowance ($/ton). */
  overageRatePerTon: number;
}

export const EMPTY_WEIGHT_INPUT: WeightCalculatorInput = {
  shingleSquares: 0,
  shingleType: 'architectural',
  shingleLayers: 1,
  masonrySqFt: 0,
  masonryThicknessIn: 4,
  masonryType: 'concrete',
  drywallSheets: 0,
  drywallThickness: 'half',
  lumberYards: 0,
  lumberType: 'dry',
  householdYards: 0,
  yardWasteYards: 0,
  yardWasteType: 'brush',
  selectedSizeSlug: '20-yard',
  overageRatePerTon: 75,
};

export interface WeightPreset {
  id: string;
  label: string;
  hint: string;
  input: WeightCalculatorInput;
}

export const WEIGHT_CALCULATOR_PRESETS: readonly WeightPreset[] = [
  {
    id: 'roof-25sq',
    label: '25-sq shingle roof',
    hint: '1 layer architectural',
    input: {
      ...EMPTY_WEIGHT_INPUT,
      shingleSquares: 25,
      shingleType: 'architectural',
      shingleLayers: 1,
      selectedSizeSlug: '20-yard',
    },
  },
  {
    id: 'roof-double',
    label: '20-sq 2-layer roof',
    hint: 'Double tear-off',
    input: {
      ...EMPTY_WEIGHT_INPUT,
      shingleSquares: 20,
      shingleType: 'architectural',
      shingleLayers: 2,
      selectedSizeSlug: '20-yard',
    },
  },
  {
    id: 'concrete-driveway',
    label: 'Concrete driveway',
    hint: '20×20 ft × 4 in slab',
    input: {
      ...EMPTY_WEIGHT_INPUT,
      masonrySqFt: 400,
      masonryThicknessIn: 4,
      masonryType: 'concrete',
      selectedSizeSlug: '10-yard',
    },
  },
  {
    id: 'kitchen-remodel',
    label: 'Kitchen & drywall gut',
    hint: '35 sheets + lumber + junk',
    input: {
      ...EMPTY_WEIGHT_INPUT,
      drywallSheets: 35,
      drywallThickness: 'half',
      lumberYards: 5,
      lumberType: 'dry',
      householdYards: 4,
      selectedSizeSlug: '15-yard',
    },
  },
  {
    id: 'garage-cleanout',
    label: '2-car garage cleanout',
    hint: '12 yd junk + 3 yd brush',
    input: {
      ...EMPTY_WEIGHT_INPUT,
      householdYards: 12,
      yardWasteYards: 3,
      yardWasteType: 'brush',
      selectedSizeSlug: '15-yard',
    },
  },
] as const;

/** Industry average material weights (lbs). */
export const SHINGLE_LBS_PER_SQUARE: Record<ShingleType, number> = {
  '3-tab': 240,
  architectural: 330,
  luxury: 420,
};

/** Solid density (lbs per cubic foot): concrete ≈ 4,050 lbs/yd³, asphalt ≈ 3,915, brick ≈ 3,240. */
export const MASONRY_LBS_PER_CUBIC_FOOT: Record<MasonryType, number> = {
  concrete: 150,
  asphalt: 145,
  brick: 120,
};

export const DRYWALL_LBS_PER_SHEET: Record<DrywallThickness, number> = {
  half: 54,
  'five-eighths': 70,
};

export const LUMBER_LBS_PER_YARD: Record<LumberType, number> = {
  dry: 450,
  'treated-composite': 750,
};

export const HOUSEHOLD_JUNK_LBS_PER_YARD = 350;

export const YARD_WASTE_LBS_PER_YARD: Record<YardWasteType, number> = {
  brush: 400,
  'sod-dirt': 2200,
};

export interface ContainerWeightLimitSpec {
  slug: RollOffSizeSlug;
  yards: 10 | 12 | 15 | 20 | 30 | 40;
  label: string;
  includedMinTons: number;
  includedMaxTons: number;
  /** Midpoint / common residential base allowance used for overage estimates. */
  typicalIncludedTons: number;
  /** Legal DOT road-haul maximum for typical local roll-off trucks. */
  maxRoadTons: number;
  /** Heavy-debris clean-load max (10-yd lowboys commonly allow up to 10 tons). */
  heavyBoxCapTons: number;
}

export const CONTAINER_WEIGHT_LIMITS: readonly ContainerWeightLimitSpec[] = [
  {
    slug: '10-yard',
    yards: 10,
    label: '10 Yard Dumpster',
    includedMinTons: 1,
    includedMaxTons: 3,
    typicalIncludedTons: 2,
    maxRoadTons: 4,
    heavyBoxCapTons: 10,
  },
  {
    slug: '12-yard',
    yards: 12,
    label: '12 Yard Dumpster',
    includedMinTons: 1.5,
    includedMaxTons: 3,
    typicalIncludedTons: 2,
    maxRoadTons: 5,
    heavyBoxCapTons: 6,
  },
  {
    slug: '15-yard',
    yards: 15,
    label: '15 Yard Dumpster',
    includedMinTons: 2,
    includedMaxTons: 3,
    typicalIncludedTons: 2.5,
    maxRoadTons: 5,
    heavyBoxCapTons: 5,
  },
  {
    slug: '20-yard',
    yards: 20,
    label: '20 Yard Dumpster',
    includedMinTons: 2,
    includedMaxTons: 4,
    typicalIncludedTons: 3,
    maxRoadTons: 6,
    heavyBoxCapTons: 6,
  },
  {
    slug: '30-yard',
    yards: 30,
    label: '30 Yard Dumpster',
    includedMinTons: 3,
    includedMaxTons: 5,
    typicalIncludedTons: 4,
    maxRoadTons: 8,
    heavyBoxCapTons: 8,
  },
  {
    slug: '40-yard',
    yards: 40,
    label: '40 Yard Dumpster',
    includedMinTons: 4,
    includedMaxTons: 6,
    typicalIncludedTons: 5,
    maxRoadTons: 10,
    heavyBoxCapTons: 10,
  },
] as const;

export type ContainerWeightStatus = 'within-limit' | 'overage-risk' | 'exceeds-road-limit';

export interface ContainerComparisonRow {
  spec: ContainerWeightLimitSpec;
  typicalPriceRange: string;
  effectiveMaxTons: number;
  overageTons: number;
  estimatedOverageCost: number;
  status: ContainerWeightStatus;
  note: string;
}

export interface MaterialBreakdownItem {
  id: 'shingles' | 'masonry' | 'drywall' | 'lumber' | 'household' | 'yard';
  label: string;
  detail: string;
  pounds: number;
  tons: number;
  estimatedYards: number;
  sharePct: number;
}

export interface WeightEstimateResult {
  hasDebris: boolean;
  totalPounds: number;
  totalTons: number;
  estimatedVolumeYards: number;
  breakdown: MaterialBreakdownItem[];
  hasHeavyInert: boolean;
  hasShingles: boolean;
  recommendedSizeSlug: RollOffSizeSlug;
  recommendedYards: 10 | 12 | 15 | 20 | 30 | 40;
  loadsNeeded: number;
  selectedComparison: ContainerComparisonRow;
  allComparisons: ContainerComparisonRow[];
  warnings: string[];
}

function clampNonNegative(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function evaluateContainer(
  spec: ContainerWeightLimitSpec,
  totalTons: number,
  estimatedVolumeYards: number,
  overageRatePerTon: number,
  isPureHeavyInert: boolean,
): ContainerComparisonRow {
  const sizeSpec = getSizeSpecBySlug(spec.slug);
  const typicalPriceRange = sizeSpec?.typicalPriceRange ?? '$300–$650';
  const effectiveMaxTons =
    spec.slug === '10-yard' && isPureHeavyInert ? spec.heavyBoxCapTons : spec.maxRoadTons;

  // Clean-load 10-yard concrete boxes often bundle 8–10 tons flat-rate rather than 2-ton residential caps.
  const effectiveIncludedTons =
    spec.slug === '10-yard' && isPureHeavyInert ? spec.heavyBoxCapTons : spec.typicalIncludedTons;

  const overageTons = Math.max(0, totalTons - effectiveIncludedTons);
  const estimatedOverageCost = Math.round(overageTons * overageRatePerTon);

  let status: ContainerWeightStatus = 'within-limit';
  let note = `Under typical ${effectiveIncludedTons}-ton allowance.`;

  if (totalTons > effectiveMaxTons) {
    status = 'exceeds-road-limit';
    note = `Exceeds ~${effectiveMaxTons}-ton legal road/hoist max — split into multiple hauls or use a heavy-debris box.`;
  } else if (isPureHeavyInert && spec.yards >= 20 && totalTons > 4) {
    status = 'exceeds-road-limit';
    note =
      'Haulers prohibit filling 20–40 yd bins with concrete/dirt; use a dedicated 10-yd lowboy instead.';
  } else if (overageTons > 0) {
    status = 'overage-risk';
    note = `~${overageTons.toFixed(1)} tons over typical ${effectiveIncludedTons}-ton base (~$${estimatedOverageCost} extra at $${overageRatePerTon}/ton).`;
  } else if (estimatedVolumeYards > spec.yards * 1.05) {
    status = 'overage-risk';
    note = `Weight fits, but est. ${estimatedVolumeYards.toFixed(1)} cu yd volume likely exceeds a ${spec.yards}-yd box.`;
  } else if (spec.slug === '10-yard' && isPureHeavyInert) {
    note = 'Fits dedicated 10-yard clean-load heavy-debris spec (up to 8–10 tons flat rate).';
  }

  return {
    spec,
    typicalPriceRange,
    effectiveMaxTons,
    overageTons,
    estimatedOverageCost,
    status,
    note,
  };
}

export function calculateDumpsterWeight(input: WeightCalculatorInput): WeightEstimateResult {
  const shingleSquares = clampNonNegative(input.shingleSquares);
  const shingleLayers = input.shingleLayers === 2 || input.shingleLayers === 3 ? input.shingleLayers : 1;
  const masonrySqFt = clampNonNegative(input.masonrySqFt);
  const masonryThicknessIn = clampNonNegative(input.masonryThicknessIn);
  const drywallSheets = clampNonNegative(input.drywallSheets);
  const lumberYards = clampNonNegative(input.lumberYards);
  const householdYards = clampNonNegative(input.householdYards);
  const yardWasteYards = clampNonNegative(input.yardWasteYards);
  const overageRatePerTon = Math.max(20, Math.min(250, clampNonNegative(input.overageRatePerTon) || 75));

  const rawItems: Array<Omit<MaterialBreakdownItem, 'sharePct'>> = [];

  if (shingleSquares > 0) {
    const lbsPerSq = SHINGLE_LBS_PER_SQUARE[input.shingleType] ?? SHINGLE_LBS_PER_SQUARE.architectural;
    const pounds = shingleSquares * lbsPerSq * shingleLayers;
    const estimatedYards = shingleSquares * shingleLayers * 0.45;
    const typeLabel =
      input.shingleType === '3-tab'
        ? '3-tab'
        : input.shingleType === 'luxury'
          ? 'luxury/heavy'
          : 'architectural';
    rawItems.push({
      id: 'shingles',
      label: 'Asphalt roofing shingles',
      detail: `${shingleSquares} sq · ${shingleLayers} layer${shingleLayers > 1 ? 's' : ''} (${typeLabel}, ~${lbsPerSq} lbs/sq)`,
      pounds,
      tons: pounds / 2000,
      estimatedYards,
    });
  }

  if (masonrySqFt > 0 && masonryThicknessIn > 0) {
    const solidCuFt = masonrySqFt * (masonryThicknessIn / 12);
    const lbsPerCuFt =
      MASONRY_LBS_PER_CUBIC_FOOT[input.masonryType] ?? MASONRY_LBS_PER_CUBIC_FOOT.concrete;
    const pounds = solidCuFt * lbsPerCuFt;
    // Broken masonry expands ~40% from air gaps inside the dumpster
    const estimatedYards = (solidCuFt / 27) * 1.4;
    const matLabel =
      input.masonryType === 'asphalt'
        ? 'Asphalt paving'
        : input.masonryType === 'brick'
          ? 'Brick / block masonry'
          : 'Concrete slab';
    rawItems.push({
      id: 'masonry',
      label: matLabel,
      detail: `${masonrySqFt} sq ft × ${masonryThicknessIn}" thick (${(solidCuFt / 27).toFixed(1)} solid cu yd)`,
      pounds,
      tons: pounds / 2000,
      estimatedYards,
    });
  }

  if (drywallSheets > 0) {
    const lbsPerSheet = DRYWALL_LBS_PER_SHEET[input.drywallThickness] ?? DRYWALL_LBS_PER_SHEET.half;
    const pounds = drywallSheets * lbsPerSheet;
    const estimatedYards = drywallSheets * 0.12;
    rawItems.push({
      id: 'drywall',
      label: 'Drywall sheets (4×8)',
      detail: `${drywallSheets} sheets · ${input.drywallThickness === 'five-eighths' ? '5/8"' : '1/2"'} (~${lbsPerSheet} lbs/sheet)`,
      pounds,
      tons: pounds / 2000,
      estimatedYards,
    });
  }

  if (lumberYards > 0) {
    const lbsPerYd = LUMBER_LBS_PER_YARD[input.lumberType] ?? LUMBER_LBS_PER_YARD.dry;
    const pounds = lumberYards * lbsPerYd;
    rawItems.push({
      id: 'lumber',
      label: input.lumberType === 'treated-composite' ? 'Treated / composite wood' : 'Framing lumber',
      detail: `${lumberYards} cu yd (~${lbsPerYd} lbs/cu yd)`,
      pounds,
      tons: pounds / 2000,
      estimatedYards: lumberYards,
    });
  }

  if (householdYards > 0) {
    const pounds = householdYards * HOUSEHOLD_JUNK_LBS_PER_YARD;
    rawItems.push({
      id: 'household',
      label: 'Household junk & furniture',
      detail: `${householdYards} cu yd (~${HOUSEHOLD_JUNK_LBS_PER_YARD} lbs/cu yd)`,
      pounds,
      tons: pounds / 2000,
      estimatedYards: householdYards,
    });
  }

  if (yardWasteYards > 0) {
    const lbsPerYd = YARD_WASTE_LBS_PER_YARD[input.yardWasteType] ?? YARD_WASTE_LBS_PER_YARD.brush;
    const pounds = yardWasteYards * lbsPerYd;
    rawItems.push({
      id: 'yard',
      label: input.yardWasteType === 'sod-dirt' ? 'Wet sod, soil & dirt' : 'Yard brush & branches',
      detail: `${yardWasteYards} cu yd (~${lbsPerYd.toLocaleString()} lbs/cu yd)`,
      pounds,
      tons: pounds / 2000,
      estimatedYards: yardWasteYards,
    });
  }

  const totalPounds = rawItems.reduce((sum, item) => sum + item.pounds, 0);
  const totalTons = totalPounds / 2000;
  const estimatedVolumeYards = rawItems.reduce((sum, item) => sum + item.estimatedYards, 0);
  const hasDebris = totalPounds > 0;

  const breakdown: MaterialBreakdownItem[] = rawItems.map((item) => ({
    ...item,
    sharePct: totalPounds > 0 ? Math.round((item.pounds / totalPounds) * 100) : 0,
  }));

  const hasMasonry = rawItems.some((i) => i.id === 'masonry');
  const hasSodDirt = yardWasteYards > 0 && input.yardWasteType === 'sod-dirt';
  const hasHeavyInert = hasMasonry || hasSodDirt;
  const hasShingles = rawItems.some((i) => i.id === 'shingles');
  const isPureHeavyInert =
    hasHeavyInert &&
    rawItems.every((i) => i.id === 'masonry' || (i.id === 'yard' && input.yardWasteType === 'sod-dirt'));

  const allComparisons = CONTAINER_WEIGHT_LIMITS.map((spec) =>
    evaluateContainer(spec, totalTons, estimatedVolumeYards, overageRatePerTon, isPureHeavyInert),
  );

  const selectedComparison =
    allComparisons.find((c) => c.spec.slug === input.selectedSizeSlug) ?? allComparisons[3];

  // Pick safest recommended container size + number of hauls
  let recommendedSizeSlug: RollOffSizeSlug = '10-yard';
  let loadsNeeded = 1;

  if (hasHeavyInert) {
    recommendedSizeSlug = '10-yard';
    loadsNeeded = Math.max(1, Math.ceil(totalTons / 9.5));
  } else if (hasShingles && totalTons > 5) {
    recommendedSizeSlug = '20-yard';
    loadsNeeded = Math.max(1, Math.ceil(totalTons / 5.5));
  } else if (estimatedVolumeYards <= 10 && totalTons <= 3) {
    recommendedSizeSlug = '10-yard';
  } else if (estimatedVolumeYards <= 12 && totalTons <= 3) {
    recommendedSizeSlug = '12-yard';
  } else if (estimatedVolumeYards <= 15 && totalTons <= 3.5) {
    recommendedSizeSlug = '15-yard';
  } else if (estimatedVolumeYards <= 20 && totalTons <= 5.5) {
    recommendedSizeSlug = '20-yard';
  } else if (estimatedVolumeYards <= 30 && totalTons <= 7.5) {
    recommendedSizeSlug = '30-yard';
  } else if (estimatedVolumeYards <= 40 && totalTons <= 9.5) {
    recommendedSizeSlug = '40-yard';
  } else {
    recommendedSizeSlug = totalTons > 9.5 ? '20-yard' : '40-yard';
    loadsNeeded = Math.max(
      Math.ceil(totalTons / (recommendedSizeSlug === '20-yard' ? 5.5 : 9.5)),
      Math.ceil(estimatedVolumeYards / (recommendedSizeSlug === '20-yard' ? 20 : 40)),
    );
  }

  const recommendedSpec =
    CONTAINER_WEIGHT_LIMITS.find((s) => s.slug === recommendedSizeSlug) ?? CONTAINER_WEIGHT_LIMITS[0];

  const warnings: string[] = [];

  if (hasHeavyInert) {
    if (!isPureHeavyInert) {
      warnings.push(
        'Keep concrete, brick, asphalt, and dirt separate from wood/household trash. Mixing inert debris into a general dumpster voids discounted clean-load pricing and triggers full per-ton landfill rates.',
      );
    }
    if (totalTons > 10) {
      warnings.push(
        `Estimated weight (${totalTons.toFixed(1)} tons) exceeds the ~10-ton DOT legal highway payload limit. Plan on ${loadsNeeded} × 10-yard heavy-debris swap loads.`,
      );
    } else {
      warnings.push(
        'Use a dedicated 10-yard heavy-debris ("lowboy") container for concrete, asphalt, brick, or dirt. Haulers do not allow filling 20–40 yard bins with dense inert material.',
      );
    }
  }

  if (hasShingles && totalTons > 3) {
    warnings.push(
      `Roofing shingles add weight fast (~${totalTons.toFixed(1)} tons estimated). Confirm at least ${Math.ceil(totalTons)} tons included in your quote or ask about clean-shingle recycling flat rates.`,
    );
  }

  if (hasDebris && !hasHeavyInert && selectedComparison.overageTons > 0) {
    warnings.push(
      `At ~${totalTons.toFixed(1)} tons, a standard ${selectedComparison.spec.yards}-yard quote (${selectedComparison.spec.typicalIncludedTons} tons included) may incur ~$${selectedComparison.estimatedOverageCost} in overage fees (at $${overageRatePerTon}/ton). Ask haulers whether stepping up a size or booking higher included tonnage is cheaper.`,
    );
  }

  if (hasDebris && (drywallSheets > 0 || householdYards > 0 || lumberYards > 0)) {
    warnings.push(
      'Tarp open containers before rain: 1 inch of rain in a 20-yard box adds ~900 lbs of water weight to absorbent drywall, carpet, and wood.',
    );
  }

  return {
    hasDebris,
    totalPounds,
    totalTons,
    estimatedVolumeYards,
    breakdown,
    hasHeavyInert,
    hasShingles,
    recommendedSizeSlug,
    recommendedYards: recommendedSpec.yards,
    loadsNeeded,
    selectedComparison,
    allComparisons,
    warnings,
  };
}

export interface ShingleWeightChartRow {
  squares: number;
  roofSqFt: number;
  threeTab1LayerTons: number;
  arch1LayerTons: number;
  arch2LayerTons: number;
  recommendedSize: string;
  sizeSlug: RollOffSizeSlug;
}

export const SHINGLE_WEIGHT_CHART: readonly ShingleWeightChartRow[] = [
  { squares: 15, roofSqFt: 1500, threeTab1LayerTons: 1.8, arch1LayerTons: 2.5, arch2LayerTons: 5.0, recommendedSize: '10–15 yd (1 layer)', sizeSlug: '15-yard' },
  { squares: 20, roofSqFt: 2000, threeTab1LayerTons: 2.4, arch1LayerTons: 3.3, arch2LayerTons: 6.6, recommendedSize: '15–20 yd (1 layer)', sizeSlug: '20-yard' },
  { squares: 25, roofSqFt: 2500, threeTab1LayerTons: 3.0, arch1LayerTons: 4.1, arch2LayerTons: 8.3, recommendedSize: '20 yd (confirm 4–5t)', sizeSlug: '20-yard' },
  { squares: 30, roofSqFt: 3000, threeTab1LayerTons: 3.6, arch1LayerTons: 5.0, arch2LayerTons: 9.9, recommendedSize: '20–30 yd (or 2 swaps)', sizeSlug: '20-yard' },
  { squares: 35, roofSqFt: 3500, threeTab1LayerTons: 4.2, arch1LayerTons: 5.8, arch2LayerTons: 11.6, recommendedSize: '2 × 15/20 yd swaps', sizeSlug: '30-yard' },
  { squares: 40, roofSqFt: 4000, threeTab1LayerTons: 4.8, arch1LayerTons: 6.6, arch2LayerTons: 13.2, recommendedSize: '2 × 20 yd swaps', sizeSlug: '30-yard' },
] as const;
