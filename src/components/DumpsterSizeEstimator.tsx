import { useId, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  ESTIMATOR_DENSITIES,
  ESTIMATOR_PROJECTS,
  ESTIMATOR_SCOPES,
  estimateDumpsterSize,
  type EstimatorDensity,
  type EstimatorProjectType,
  type EstimatorScope,
} from '../lib/size-estimator';

export interface DumpsterSizeEstimatorProps {
  id?: string;
  compact?: boolean;
}

/**
 * Interactive dumpster size & debris weight estimator.
 * Uses native form controls (select + radio fieldsets) and a polite live output region
 * so keyboard and assistive-tech users get immediate container recommendations.
 */
export function DumpsterSizeEstimator({
  id = 'size-calculator',
  compact = false,
}: DumpsterSizeEstimatorProps) {
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const projectSelectId = `${baseId}-project`;

  const [projectType, setProjectType] = useState<EstimatorProjectType>('cleanout');
  const [scope, setScope] = useState<EstimatorScope>('medium');
  const [density, setDensity] = useState<EstimatorDensity>('light');

  const selectedProject =
    ESTIMATOR_PROJECTS.find((p) => p.id === projectType) ?? ESTIMATOR_PROJECTS[0];
  const result = estimateDumpsterSize({ projectType, scope, density });

  function handleProjectChange(next: EstimatorProjectType) {
    setProjectType(next);
    const meta = ESTIMATOR_PROJECTS.find((p) => p.id === next);
    if (meta) {
      setDensity(meta.defaultDensity);
    }
  }

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="card overflow-hidden p-0 scroll-mt-24"
    >
      <div className="hazard-bar" aria-hidden="true" />
      <div className={compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'}>
        <p className="eyebrow text-brand-600">Interactive estimator</p>
        <h2
          id={headingId}
          className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl"
        >
          Dumpster size &amp; debris weight calculator
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Choose your project, approximate scale, and debris weight to get an instant container
          recommendation with 2027 national price ranges and DOT weight checks.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <form
            aria-labelledby={headingId}
            onSubmit={(e) => e.preventDefault()}
            className="space-y-5"
          >
            <div>
              <label htmlFor={projectSelectId} className="label text-charcoal-700">
                1. Project type
              </label>
              <select
                id={projectSelectId}
                name="projectType"
                value={projectType}
                onChange={(e) => handleProjectChange(e.target.value as EstimatorProjectType)}
                className="input min-h-[48px] border-charcoal-900 text-base font-medium"
              >
                {ESTIMATOR_PROJECTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="space-y-2.5">
              <legend className="label text-charcoal-700">2. Project size</legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {ESTIMATOR_SCOPES.map((s) => {
                  const inputId = `${baseId}-scope-${s.id}`;
                  const checked = scope === s.id;
                  return (
                    <div
                      key={s.id}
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
                        name={`${baseId}-scope`}
                        value={s.id}
                        checked={checked}
                        onChange={() => setScope(s.id)}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer"
                      />
                      <label htmlFor={inputId} className="block flex-1 cursor-pointer">
                        <span className="block font-mono text-xs font-bold uppercase tracking-wider text-ink">
                          {s.label}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-charcoal-600">
                          {selectedProject.scopeHints[s.id]}
                        </span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2.5">
              <legend className="label text-charcoal-700">3. Debris density</legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {ESTIMATOR_DENSITIES.map((d) => {
                  const inputId = `${baseId}-density-${d.id}`;
                  const checked = density === d.id;
                  return (
                    <div
                      key={d.id}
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
                        name={`${baseId}-density`}
                        value={d.id}
                        checked={checked}
                        onChange={() => setDensity(d.id)}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer"
                      />
                      <label htmlFor={inputId} className="block flex-1 cursor-pointer">
                        <span className="block font-mono text-xs font-bold uppercase tracking-wider text-ink">
                          {d.label}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-charcoal-600">
                          {d.hint}
                        </span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </fieldset>
          </form>

          <output
            aria-live="polite"
            aria-atomic="true"
            className="flex flex-col justify-between border-2 border-charcoal-900 bg-charcoal-900 p-5 text-white shadow-[4px_4px_0_0_#ff4d00]"
          >
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-400">
                Recommended container
              </p>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-4xl uppercase tracking-tight text-white">
                  {result.recommendedYards}{' '}
                  <span className="text-brand-500">Yard</span>
                </p>
                <p className="font-mono text-sm font-bold text-brand-400">
                  {result.typicalPriceRange}
                </p>
              </div>
              <p className="mt-1 font-mono text-xs text-charcoal-300">
                {result.dimensions} · {result.pickupLoads}
              </p>

              <p className="mt-3 text-sm leading-relaxed text-charcoal-200">{result.rationale}</p>

              <dl className="mt-4 grid grid-cols-2 gap-2.5 border-t border-charcoal-700 pt-4 text-xs">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                    Est. volume
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold text-white">
                    {result.estimatedVolumeRange}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                    Est. debris weight
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold text-white">
                    {result.estimatedWeightRange}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                    Typical included weight allowance
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold text-charcoal-200">
                    {result.weightAllowance}
                  </dd>
                </div>
              </dl>

              {result.weightWarning && (
                <div className="mt-4 border-l-4 border-hazard bg-charcoal-800 p-3 text-xs leading-relaxed text-charcoal-100">
                  <strong className="font-mono uppercase tracking-wider text-hazard">
                    Weight check:{' '}
                  </strong>
                  {result.weightWarning}
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-charcoal-700 pt-4">
              <Link
                to="/sizes/$slug"
                params={{ slug: result.recommendedSlug }}
                className="btn-primary flex-1 text-center text-xs"
              >
                {result.recommendedYards}-Yard Specs →
              </Link>
              <Link
                to="/search"
                search={{ size: String(result.recommendedYards) }}
                rel="nofollow"
                className="btn-outline-light flex-1 text-center text-xs"
              >
                Find Local Haulers
              </Link>
              {result.stepUpSlug && result.stepUpYards && (
                <p className="w-full pt-1 text-center font-mono text-[11px] text-charcoal-400">
                  Between sizes?{' '}
                  <Link
                    to="/sizes/$slug"
                    params={{ slug: result.stepUpSlug }}
                    className="text-brand-400 underline hover:text-brand-300"
                  >
                    Compare a {result.stepUpYards}-yard box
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
