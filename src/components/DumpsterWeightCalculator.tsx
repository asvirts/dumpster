import { useId, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  CONTAINER_WEIGHT_LIMITS,
  EMPTY_WEIGHT_INPUT,
  WEIGHT_CALCULATOR_PRESETS,
  calculateDumpsterWeight,
  type DrywallThickness,
  type LumberType,
  type MasonryType,
  type RollOffSizeSlug,
  type ShingleType,
  type WeightCalculatorInput,
  type YardWasteType,
} from '../lib/weight-calculator';

export interface DumpsterWeightCalculatorProps {
  id?: string;
}

function parseNonNeg(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * Interactive dumpster & asphalt shingle weight calculator.
 * Estimates total pounds and short tons across roofing shingles, concrete/asphalt/brick,
 * drywall, framing lumber, household junk, and yard waste, comparing against typical
 * 1–6 ton included dumpster limits and DOT axle caps.
 */
export function DumpsterWeightCalculator({
  id = 'dumpster-weight-calculator',
}: DumpsterWeightCalculatorProps) {
  const baseId = useId();
  const headingId = `${baseId}-heading`;

  const [input, setInput] = useState<WeightCalculatorInput>(() => WEIGHT_CALCULATOR_PRESETS[0].input);

  const result = calculateDumpsterWeight(input);
  const selected = result.selectedComparison;

  function patch<K extends keyof WeightCalculatorInput>(key: K, value: WeightCalculatorInput[K]) {
    setInput((prev) => ({ ...prev, [key]: value }));
  }

  function clearAll() {
    setInput({ ...EMPTY_WEIGHT_INPUT, selectedSizeSlug: input.selectedSizeSlug });
  }

  const statusBadge =
    selected.status === 'exceeds-road-limit'
      ? {
          label: 'Exceeds legal haul limit',
          classes: 'bg-brand-600 text-white',
        }
      : selected.status === 'overage-risk'
        ? {
            label: 'Overage fee risk',
            classes: 'bg-hazard text-charcoal-900',
          }
        : {
            label: 'Within typical weight cap',
            classes: 'bg-green-600 text-white',
          };

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="card overflow-hidden p-0 scroll-mt-24"
    >
      <div className="hazard-bar" aria-hidden="true" />
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-brand-600">Interactive tonnage &amp; shingle estimator</p>
            <h2
              id={headingId}
              className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl"
            >
              Dumpster &amp; shingle weight calculator
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Estimate load weight across asphalt shingles, concrete/asphalt slabs, drywall sheets,
              lumber, household junk, and yard waste. Combine multiple materials or start with a
              project preset to check 1–6 ton included limits and avoid $45–$100/ton overage fees.
            </p>
          </div>
          <button
            type="button"
            onClick={clearAll}
            className="btn-secondary min-h-[44px] px-3 py-2 text-xs"
          >
            Clear all
          </button>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
            Common job presets
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {WEIGHT_CALCULATOR_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setInput({ ...preset.input })}
                className="min-h-[44px] border-2 border-charcoal-200 bg-surface px-3 py-2 text-left text-xs transition hover:border-charcoal-900 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span className="block font-bold text-ink">{preset.label}</span>
                <span className="font-mono text-[11px] text-muted">{preset.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <form
            aria-labelledby={headingId}
            onSubmit={(e) => e.preventDefault()}
            className="space-y-5"
          >
            {/* 1. Asphalt Shingles */}
            <fieldset className="border-2 border-charcoal-200 bg-surface p-4">
              <legend className="px-1 font-mono text-xs font-bold uppercase tracking-wider text-ink">
                1. Asphalt roofing shingles
              </legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor={`${baseId}-shingle-sq`} className="label text-charcoal-700">
                    Roofing squares
                  </label>
                  <input
                    id={`${baseId}-shingle-sq`}
                    name="shingleSquares"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="1"
                    value={input.shingleSquares || ''}
                    placeholder="0"
                    onChange={(e) => patch('shingleSquares', parseNonNeg(e.target.value))}
                    aria-describedby={`${baseId}-shingle-hint`}
                    className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-shingle-type`} className="label text-charcoal-700">
                    Shingle type
                  </label>
                  <select
                    id={`${baseId}-shingle-type`}
                    name="shingleType"
                    value={input.shingleType}
                    onChange={(e) => patch('shingleType', e.target.value as ShingleType)}
                    className="input min-h-[48px] border-charcoal-900 text-sm font-medium"
                  >
                    <option value="3-tab">3-tab (~240 lbs/sq)</option>
                    <option value="architectural">Architectural (~330 lbs/sq)</option>
                    <option value="luxury">Luxury / heavy (~420 lbs/sq)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`${baseId}-shingle-layers`} className="label text-charcoal-700">
                    Layers
                  </label>
                  <select
                    id={`${baseId}-shingle-layers`}
                    name="shingleLayers"
                    value={String(input.shingleLayers)}
                    onChange={(e) =>
                      patch('shingleLayers', Number(e.target.value) as 1 | 2 | 3)
                    }
                    className="input min-h-[48px] border-charcoal-900 text-sm font-medium"
                  >
                    <option value="1">1 layer</option>
                    <option value="2">2 layers</option>
                    <option value="3">3 layers</option>
                  </select>
                </div>
              </div>
              <p id={`${baseId}-shingle-hint`} className="mt-1.5 text-xs text-muted">
                1 roofing square = 100 sq ft of roof surface (typical 2,000 sq ft home ≈ 22–28 sq).
              </p>
            </fieldset>

            {/* 2. Concrete / Asphalt / Brick */}
            <fieldset className="border-2 border-charcoal-200 bg-surface p-4">
              <legend className="px-1 font-mono text-xs font-bold uppercase tracking-wider text-ink">
                2. Concrete, asphalt or brick slab
              </legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor={`${baseId}-masonry-sqft`} className="label text-charcoal-700">
                    Area (sq ft)
                  </label>
                  <input
                    id={`${baseId}-masonry-sqft`}
                    name="masonrySqFt"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={input.masonrySqFt || ''}
                    placeholder="0"
                    onChange={(e) => patch('masonrySqFt', parseNonNeg(e.target.value))}
                    className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-masonry-thick`} className="label text-charcoal-700">
                    Thickness (inches)
                  </label>
                  <input
                    id={`${baseId}-masonry-thick`}
                    name="masonryThicknessIn"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    max="24"
                    step="any"
                    value={input.masonryThicknessIn || ''}
                    onChange={(e) => patch('masonryThicknessIn', parseNonNeg(e.target.value))}
                    className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-masonry-type`} className="label text-charcoal-700">
                    Material
                  </label>
                  <select
                    id={`${baseId}-masonry-type`}
                    name="masonryType"
                    value={input.masonryType}
                    onChange={(e) => patch('masonryType', e.target.value as MasonryType)}
                    className="input min-h-[48px] border-charcoal-900 text-sm font-medium"
                  >
                    <option value="concrete">Concrete (~150 lbs/cu ft)</option>
                    <option value="asphalt">Asphalt (~145 lbs/cu ft)</option>
                    <option value="brick">Brick / block (~120 lbs/cu ft)</option>
                  </select>
                </div>
              </div>
              <p className="mt-1.5 text-xs text-muted">
                Standard residential sidewalks &amp; driveways are 4" thick (aprons often 5–6").
              </p>
            </fieldset>

            {/* 3. Drywall & Framing Lumber */}
            <div className="grid gap-4 sm:grid-cols-2">
              <fieldset className="border-2 border-charcoal-200 bg-surface p-4">
                <legend className="px-1 font-mono text-xs font-bold uppercase tracking-wider text-ink">
                  3. Drywall sheets (4×8 ft)
                </legend>
                <div className="mt-2 space-y-3">
                  <div>
                    <label htmlFor={`${baseId}-drywall-sheets`} className="label text-charcoal-700">
                      Number of sheets
                    </label>
                    <input
                      id={`${baseId}-drywall-sheets`}
                      name="drywallSheets"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={input.drywallSheets || ''}
                      placeholder="0"
                      onChange={(e) => patch('drywallSheets', parseNonNeg(e.target.value))}
                      className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-drywall-thick`} className="label text-charcoal-700">
                      Sheet thickness
                    </label>
                    <select
                      id={`${baseId}-drywall-thick`}
                      name="drywallThickness"
                      value={input.drywallThickness}
                      onChange={(e) =>
                        patch('drywallThickness', e.target.value as DrywallThickness)
                      }
                      className="input min-h-[48px] border-charcoal-900 text-sm font-medium"
                    >
                      <option value="half">1/2" standard (~54 lbs/sheet)</option>
                      <option value="five-eighths">5/8" fire-code (~70 lbs/sheet)</option>
                    </select>
                  </div>
                </div>
              </fieldset>

              <fieldset className="border-2 border-charcoal-200 bg-surface p-4">
                <legend className="px-1 font-mono text-xs font-bold uppercase tracking-wider text-ink">
                  4. Framing lumber &amp; deck wood
                </legend>
                <div className="mt-2 space-y-3">
                  <div>
                    <label htmlFor={`${baseId}-lumber-yd`} className="label text-charcoal-700">
                      Estimated volume (cu yd)
                    </label>
                    <input
                      id={`${baseId}-lumber-yd`}
                      name="lumberYards"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={input.lumberYards || ''}
                      placeholder="0"
                      onChange={(e) => patch('lumberYards', parseNonNeg(e.target.value))}
                      className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-lumber-type`} className="label text-charcoal-700">
                      Wood density
                    </label>
                    <select
                      id={`${baseId}-lumber-type`}
                      name="lumberType"
                      value={input.lumberType}
                      onChange={(e) => patch('lumberType', e.target.value as LumberType)}
                      className="input min-h-[48px] border-charcoal-900 text-sm font-medium"
                    >
                      <option value="dry">Dry framing / demo (~450 lbs/yd³)</option>
                      <option value="treated-composite">
                        Treated / composite deck (~750 lbs/yd³)
                      </option>
                    </select>
                  </div>
                </div>
              </fieldset>
            </div>

            {/* 5. Household Junk & 6. Yard Waste */}
            <div className="grid gap-4 sm:grid-cols-2">
              <fieldset className="border-2 border-charcoal-200 bg-surface p-4">
                <legend className="px-1 font-mono text-xs font-bold uppercase tracking-wider text-ink">
                  5. Household junk &amp; furniture
                </legend>
                <div className="mt-2">
                  <label htmlFor={`${baseId}-household-yd`} className="label text-charcoal-700">
                    Estimated volume (cu yd)
                  </label>
                  <input
                    id={`${baseId}-household-yd`}
                    name="householdYards"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={input.householdYards || ''}
                    placeholder="0"
                    onChange={(e) => patch('householdYards', parseNonNeg(e.target.value))}
                    className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                  />
                  <p className="mt-1.5 text-xs text-muted">
                    ~350 lbs/cu yd. 1 full-size pickup bed ≈ 3 cu yd.
                  </p>
                </div>
              </fieldset>

              <fieldset className="border-2 border-charcoal-200 bg-surface p-4">
                <legend className="px-1 font-mono text-xs font-bold uppercase tracking-wider text-ink">
                  6. Yard waste, brush &amp; sod
                </legend>
                <div className="mt-2 space-y-3">
                  <div>
                    <label htmlFor={`${baseId}-yard-yd`} className="label text-charcoal-700">
                      Estimated volume (cu yd)
                    </label>
                    <input
                      id={`${baseId}-yard-yd`}
                      name="yardWasteYards"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={input.yardWasteYards || ''}
                      placeholder="0"
                      onChange={(e) => patch('yardWasteYards', parseNonNeg(e.target.value))}
                      className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-yard-type`} className="label text-charcoal-700">
                      Green-waste type
                    </label>
                    <select
                      id={`${baseId}-yard-type`}
                      name="yardWasteType"
                      value={input.yardWasteType}
                      onChange={(e) => patch('yardWasteType', e.target.value as YardWasteType)}
                      className="input min-h-[48px] border-charcoal-900 text-sm font-medium"
                    >
                      <option value="brush">Branches, brush &amp; leaves (~400 lbs/yd³)</option>
                      <option value="sod-dirt">Wet sod, topsoil &amp; dirt (~2,200 lbs/yd³)</option>
                    </select>
                  </div>
                </div>
              </fieldset>
            </div>

            {/* Target container & overage rate */}
            <div className="grid gap-4 border-t-2 border-charcoal-200 pt-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${baseId}-container`} className="label text-charcoal-700">
                  Compare against container size
                </label>
                <select
                  id={`${baseId}-container`}
                  name="selectedSizeSlug"
                  value={input.selectedSizeSlug}
                  onChange={(e) => patch('selectedSizeSlug', e.target.value as RollOffSizeSlug)}
                  className="input min-h-[48px] border-charcoal-900 text-sm font-semibold"
                >
                  {CONTAINER_WEIGHT_LIMITS.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.yards}-Yard ({c.includedMinTons}–{c.includedMaxTons} tons incl.)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`${baseId}-overage-rate`} className="label text-charcoal-700">
                  Local overage rate ($/ton)
                </label>
                <input
                  id={`${baseId}-overage-rate`}
                  name="overageRatePerTon"
                  type="number"
                  inputMode="numeric"
                  min="20"
                  max="250"
                  step="5"
                  value={input.overageRatePerTon}
                  onChange={(e) => patch('overageRatePerTon', parseNonNeg(e.target.value))}
                  className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                />
              </div>
            </div>
          </form>

          {/* Live Output Panel */}
          <output
            aria-live="polite"
            aria-atomic="true"
            className="flex flex-col justify-between border-2 border-charcoal-900 bg-charcoal-900 p-5 text-white shadow-[4px_4px_0_0_#ff4d00]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-400">
                  Estimated debris weight
                </p>
                {result.hasDebris && (
                  <span
                    className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${statusBadge.classes}`}
                  >
                    {statusBadge.label}
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-4xl uppercase tracking-tight text-white">
                  {result.totalTons.toFixed(2)}{' '}
                  <span className="text-brand-500">tons</span>
                </p>
                <p className="font-mono text-sm font-bold text-charcoal-200">
                  {Math.round(result.totalPounds).toLocaleString()} lbs
                </p>
              </div>

              <p className="mt-1 font-mono text-xs text-charcoal-300">
                Est. loose volume: ~{result.estimatedVolumeYards.toFixed(1)} cu yd
              </p>

              {/* Selected container check */}
              {result.hasDebris ? (
                <div className="mt-4 border-t border-charcoal-700 pt-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                    {selected.spec.label} weight check
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">{selected.note}</p>
                  <dl className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                        Typical included cap
                      </dt>
                      <dd className="mt-0.5 font-mono font-semibold text-white">
                        {selected.spec.includedMinTons}–{selected.spec.includedMaxTons} tons
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                        Est. overage fee
                      </dt>
                      <dd className="mt-0.5 font-mono font-semibold text-brand-400">
                        {selected.overageTons > 0
                          ? `~$${selected.estimatedOverageCost} (+${selected.overageTons.toFixed(1)}t)`
                          : '$0 (within base)'}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                        Safest recommended setup
                      </dt>
                      <dd className="mt-0.5 font-mono font-bold text-white">
                        {result.loadsNeeded > 1 ? `${result.loadsNeeded} × ` : ''}
                        {result.recommendedYards}-Yard{' '}
                        {result.hasHeavyInert ? 'Heavy-Debris Lowboy' : 'Roll-Off Dumpster'}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="mt-4 border-t border-charcoal-700 pt-4 text-sm text-charcoal-300">
                  Enter one or more material quantities on the left (or click a job preset above) to
                  calculate total tonnage and check container weight limits.
                </p>
              )}

              {/* Material Breakdown */}
              {result.breakdown.length > 0 && (
                <div className="mt-4 border-t border-charcoal-700 pt-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                    Load breakdown
                  </p>
                  <ul className="mt-2 space-y-2 text-xs">
                    {result.breakdown.map((item) => (
                      <li key={item.id} className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-semibold text-white">{item.label}</span>
                          <span className="block text-[11px] text-charcoal-300">{item.detail}</span>
                        </div>
                        <span className="shrink-0 text-right font-mono font-semibold text-brand-400">
                          {item.tons.toFixed(2)} t
                          <span className="block text-[10px] text-charcoal-400">
                            {Math.round(item.pounds).toLocaleString()} lb
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {result.warnings.length > 0 && (
                <div className="mt-4 space-y-2">
                  {result.warnings.map((w) => (
                    <div
                      key={w}
                      className="border-l-4 border-hazard bg-charcoal-800 p-3 text-xs leading-relaxed text-charcoal-100"
                    >
                      <strong className="font-mono uppercase tracking-wider text-hazard">
                        Overage &amp; DOT note:{' '}
                      </strong>
                      {w}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-charcoal-700 pt-4">
              <Link
                to="/sizes/$slug"
                params={{ slug: result.recommendedSizeSlug }}
                className="btn-primary flex-1 text-center text-xs"
              >
                {result.recommendedYards}-Yard Specs →
              </Link>
              <Link
                to="/search"
                search={{
                  size: String(result.recommendedYards),
                  material: result.hasHeavyInert
                    ? 'concrete'
                    : result.hasShingles
                      ? 'roofing'
                      : undefined,
                }}
                rel="nofollow"
                className="btn-outline-light flex-1 text-center text-xs"
              >
                Find Local Haulers
              </Link>
            </div>
          </output>
        </div>

        {/* All Container Weight Comparison Table */}
        {result.hasDebris && (
          <div className="mt-8 border-t-2 border-charcoal-200 pt-6">
            <h3 className="font-display text-lg uppercase tracking-tight text-ink">
              How your {result.totalTons.toFixed(2)}-ton load compares across dumpster sizes
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-2 border-charcoal-900 text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-charcoal-900 bg-charcoal-900 font-mono text-[11px] uppercase tracking-wider text-white">
                    <th scope="col" className="px-3 py-2.5">
                      Size
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Included limit
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Max road haul
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Status &amp; est. overage
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-white">
                  {result.allComparisons.map((row) => {
                    const isSelected = row.spec.slug === input.selectedSizeSlug;
                    const badgeClass =
                      row.status === 'exceeds-road-limit'
                        ? 'bg-brand-600 text-white'
                        : row.status === 'overage-risk'
                          ? 'bg-hazard text-charcoal-900'
                          : 'bg-green-600 text-white';
                    const badgeText =
                      row.status === 'exceeds-road-limit'
                        ? 'Over max'
                        : row.status === 'overage-risk'
                          ? 'Overage'
                          : 'OK';
                    return (
                      <tr key={row.spec.slug} className={isSelected ? 'bg-brand-50' : ''}>
                        <th scope="row" className="px-3 py-2.5 font-bold text-ink">
                          <Link
                            to="/sizes/$slug"
                            params={{ slug: row.spec.slug }}
                            className="text-ink no-underline hover:text-brand-600"
                          >
                            {row.spec.yards} yd →
                          </Link>
                        </th>
                        <td className="px-3 py-2.5 font-mono text-xs text-charcoal-700">
                          {row.spec.includedMinTons}–{row.spec.includedMaxTons} tons
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-charcoal-700">
                          ~{row.effectiveMaxTons} tons
                        </td>
                        <td className="px-3 py-2.5 text-charcoal-700">
                          <span
                            className={`mr-2 inline-block px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${badgeClass}`}
                          >
                            {badgeText}
                          </span>
                          <span>{row.note}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
