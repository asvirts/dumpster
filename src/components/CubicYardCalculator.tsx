import { useId, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  CUBIC_YARD_PRESETS,
  calculateCubicYards,
  type CubicYardUnitMode,
} from '../lib/cubic-yard-calculator';

export interface CubicYardCalculatorProps {
  id?: string;
}

const UNIT_MODES: ReadonlyArray<{
  id: CubicYardUnitMode;
  label: string;
  hint: string;
}> = [
  { id: 'feet', label: 'Feet (ft)', hint: 'L × W × H all in feet' },
  { id: 'inches', label: 'Inches (in)', hint: 'L × W × H all in inches' },
  { id: 'feet-inches-depth', label: 'Area (ft) × Depth (in)', hint: 'Slabs, mulch & soil' },
];

function parseNumericInput(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function formatNumber(n: number, decimals = 2): string {
  if (!Number.isFinite(n) || n === 0) return '0';
  if (n >= 1000) {
    return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
  }
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals === 0 ? 0 : 0,
    maximumFractionDigits: decimals,
  });
}

/**
 * Interactive cubic yard & cubic feet calculator.
 * Converts L × W × H (feet, inches, or area ft × depth in) into cubic feet,
 * cubic yards, pickup truck loads, and recommended roll-off dumpster size.
 */
export function CubicYardCalculator({ id = 'cubic-yard-calculator' }: CubicYardCalculatorProps) {
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const lengthId = `${baseId}-length`;
  const widthId = `${baseId}-width`;
  const heightId = `${baseId}-height`;
  const qtyId = `${baseId}-qty`;

  const [unitMode, setUnitMode] = useState<CubicYardUnitMode>('feet');
  const [lengthRaw, setLengthRaw] = useState('12');
  const [widthRaw, setWidthRaw] = useState('8');
  const [heightRaw, setHeightRaw] = useState('4');
  const [qtyRaw, setQtyRaw] = useState('1');

  const length = parseNumericInput(lengthRaw);
  const width = parseNumericInput(widthRaw);
  const height = parseNumericInput(heightRaw);
  const quantity = Math.max(1, Math.floor(parseNumericInput(qtyRaw) || 1));

  const result = calculateCubicYards({ unitMode, length, width, height, quantity });
  const rec = result.recommendation;

  const lwUnit = unitMode === 'inches' ? 'inches' : 'feet';
  const heightUnit = unitMode === 'feet' ? 'feet' : 'inches';
  const heightLabel = unitMode === 'feet-inches-depth' ? 'Depth / thickness' : 'Height / depth';

  function applyPreset(preset: (typeof CUBIC_YARD_PRESETS)[number]) {
    setUnitMode(preset.input.unitMode);
    setLengthRaw(String(preset.input.length));
    setWidthRaw(String(preset.input.width));
    setHeightRaw(String(preset.input.height));
    setQtyRaw(String(preset.input.quantity ?? 1));
  }

  function resetDefaults() {
    setUnitMode('feet');
    setLengthRaw('12');
    setWidthRaw('8');
    setHeightRaw('4');
    setQtyRaw('1');
  }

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
            <p className="eyebrow text-brand-600">Interactive volume tool</p>
            <h2
              id={headingId}
              className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl"
            >
              Cubic yard &amp; cubic feet calculator
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Enter the length, width, and height (or slab depth) of your debris pile, container, or
              material area to get instant cubic yards, cubic feet (27 cu ft = 1 cu yd), pickup
              truck loads, and the right roll-off dumpster size.
            </p>
          </div>
          <button
            type="button"
            onClick={resetDefaults}
            className="btn-secondary min-h-[44px] px-3 py-2 text-xs"
          >
            Reset
          </button>
        </div>

        {/* Quick presets */}
        <div className="mt-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
            Quick examples
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CUBIC_YARD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="min-h-[44px] border-2 border-charcoal-200 bg-surface px-3 py-2 text-left text-xs transition hover:border-charcoal-900 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span className="block font-bold text-ink">{preset.label}</span>
                <span className="font-mono text-[11px] text-muted">{preset.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <form
            aria-labelledby={headingId}
            onSubmit={(e) => e.preventDefault()}
            className="space-y-5"
          >
            <fieldset className="space-y-2.5">
              <legend className="label text-charcoal-700">1. Measurement units</legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {UNIT_MODES.map((m) => {
                  const inputId = `${baseId}-unit-${m.id}`;
                  const checked = unitMode === m.id;
                  return (
                    <div
                      key={m.id}
                      className={[
                        'flex min-h-[48px] items-start gap-2.5 border-2 p-3 transition',
                        checked
                          ? 'border-charcoal-900 bg-brand-50'
                          : 'border-charcoal-200 bg-surface hover:border-charcoal-700',
                      ].join(' ')}
                    >
                      <input
                        id={inputId}
                        type="radio"
                        name={`${baseId}-unit`}
                        value={m.id}
                        checked={checked}
                        onChange={() => setUnitMode(m.id)}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer"
                      />
                      <label htmlFor={inputId} className="block flex-1 cursor-pointer">
                        <span className="block font-mono text-xs font-bold uppercase tracking-wider text-ink">
                          {m.label}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-charcoal-600">
                          {m.hint}
                        </span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="label text-charcoal-700">2. Dimensions</legend>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor={lengthId} className="label text-charcoal-700">
                    Length ({lwUnit})
                  </label>
                  <input
                    id={lengthId}
                    name="length"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={lengthRaw}
                    onChange={(e) => setLengthRaw(e.target.value)}
                    className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor={widthId} className="label text-charcoal-700">
                    Width ({lwUnit})
                  </label>
                  <input
                    id={widthId}
                    name="width"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={widthRaw}
                    onChange={(e) => setWidthRaw(e.target.value)}
                    className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor={heightId} className="label text-charcoal-700">
                    {heightLabel} ({heightUnit})
                  </label>
                  <input
                    id={heightId}
                    name="height"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={heightRaw}
                    onChange={(e) => setHeightRaw(e.target.value)}
                    className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
                  />
                </div>
              </div>
            </fieldset>

            <div className="max-w-xs">
              <label htmlFor={qtyId} className="label text-charcoal-700">
                3. Number of piles / areas (optional)
              </label>
              <input
                id={qtyId}
                name="quantity"
                type="number"
                inputMode="numeric"
                min="1"
                max="100"
                step="1"
                value={qtyRaw}
                onChange={(e) => setQtyRaw(e.target.value)}
                aria-describedby={`${baseId}-qty-hint`}
                className="input min-h-[48px] border-charcoal-900 font-mono text-base font-semibold"
              />
              <p id={`${baseId}-qty-hint`} className="mt-1 text-xs text-muted">
                Leave at 1 for a single pile, room, or slab.
              </p>
            </div>
          </form>

          <output
            aria-live="polite"
            aria-atomic="true"
            className="flex flex-col justify-between border-2 border-charcoal-900 bg-charcoal-900 p-5 text-white shadow-[4px_4px_0_0_#ff4d00]"
          >
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-400">
                Calculated volume
              </p>

              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-4xl uppercase tracking-tight text-white">
                  {formatNumber(result.cubicYards, 2)}{' '}
                  <span className="text-brand-500">cu yd</span>
                </p>
                <p className="font-mono text-sm font-bold text-brand-400">
                  {formatNumber(result.cubicFeet, 1)} cu ft
                </p>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-charcoal-700 pt-4 text-xs">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                    Pickup truck loads
                  </dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold text-white">
                    ~{formatNumber(result.pickupLoads, 1)} loads
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                    33-gal trash bags
                  </dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold text-white">
                    ~{result.trashBags.toLocaleString()} bags
                  </dd>
                </div>
                <div className="col-span-2 border-t border-charcoal-700 pt-3">
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-brand-400">
                    Recommended roll-off dumpster
                  </dt>
                  <dd className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-display text-2xl uppercase text-white">
                      {rec.loadsNeeded > 1 ? `${rec.loadsNeeded} × ` : ''}
                      {rec.yards}-Yard Dumpster
                    </span>
                    <span className="font-mono text-xs font-bold text-brand-400">
                      {rec.typicalPriceRange}
                    </span>
                  </dd>
                  <p className="mt-1 font-mono text-[11px] text-charcoal-300">
                    {rec.dimensions} · {rec.weightAllowance}
                  </p>
                </div>
              </dl>

              <p className="mt-3 text-xs leading-relaxed text-charcoal-200">{rec.rationale}</p>

              {result.smallLoadNote && (
                <div className="mt-3 border-l-4 border-brand-500 bg-charcoal-800 p-3 text-xs leading-relaxed text-charcoal-100">
                  <strong className="font-mono uppercase tracking-wider text-brand-400">
                    Small load tip:{' '}
                  </strong>
                  {result.smallLoadNote}{' '}
                  <Link
                    to="/services/$slug"
                    params={{ slug: 'small-dumpster-rental' }}
                    className="font-semibold text-brand-400 underline hover:text-brand-300"
                  >
                    Compare small &amp; mini dumpsters →
                  </Link>
                </div>
              )}

              <div className="mt-3 border-l-4 border-hazard bg-charcoal-800 p-3 text-xs leading-relaxed text-charcoal-100">
                <strong className="font-mono uppercase tracking-wider text-hazard">
                  Heavy debris check:{' '}
                </strong>
                {result.heavyMaterialNote}{' '}
                <Link
                  to="/calculators/dumpster-weight-calculator"
                  className="font-semibold text-brand-400 underline hover:text-brand-300"
                >
                  Check weight in tons →
                </Link>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-charcoal-700 pt-4">
              <Link
                to="/sizes/$slug"
                params={{ slug: rec.slug }}
                className="btn-primary flex-1 text-center text-xs"
              >
                {rec.yards}-Yard Specs →
              </Link>
              <Link
                to="/search"
                search={{ size: String(rec.yards) }}
                rel="nofollow"
                className="btn-outline-light flex-1 text-center text-xs"
              >
                Find Local Haulers
              </Link>
              {rec.stepUpSlug && rec.stepUpYards && (
                <p className="w-full pt-1 text-center font-mono text-[11px] text-charcoal-400">
                  Close to the brim?{' '}
                  <Link
                    to="/sizes/$slug"
                    params={{ slug: rec.stepUpSlug }}
                    className="text-brand-400 underline hover:text-brand-300"
                  >
                    Step up to a {rec.stepUpYards}-yard box
                  </Link>{' '}
                  (often just $30–$75 more).
                </p>
              )}
            </div>
          </output>
        </div>
      </div>
    </section>
  );
}
