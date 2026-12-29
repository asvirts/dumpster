import { Link, useRouterState } from '@tanstack/react-router';
import { buildPartnerGoPath } from '../lib/affiliates';
import { type AngiCategoryEntry } from '../lib/angi-links';
import { Route as RootRoute } from '../routes/__root';
import { trackAffiliateClick } from './PartnerQuoteBox';

export interface ProjectProsBoxProps {
  context: string;
  categories: readonly AngiCategoryEntry[];
  eyebrow?: string;
  heading?: string;
  subtext?: string;
  city?: string;
  state?: string;
  citySlug?: string;
  stateSlug?: string;
  zip?: string;
  size?: string;
  slug?: string;
  showBrowseAll?: boolean;
}

/**
 * Contextual home-project contractor quote cards backed by Angi CJ category links.
 * Renders only when Angi CJ is configured (`monetization.projectCrossSellEnabled`),
 * ensuring zero unmonetized link leakage while capturing high-EPC contractor intent
 * from visitors planning roofing, remodeling, concrete, deck, yard, or moving projects.
 */
export function ProjectProsBox({
  context,
  categories,
  eyebrow = 'Need a contractor for the job too?',
  heading,
  subtext = 'Compare free, no-obligation quotes from prescreened local pros for the project behind your cleanout or remodel.',
  city,
  state,
  citySlug,
  stateSlug,
  zip,
  size,
  slug,
  showBrowseAll = true,
}: ProjectProsBoxProps) {
  const { monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!monetization.projectCrossSellEnabled || categories.length === 0) return null;

  const areaLabel = city && state ? `${city}, ${state}` : city || state || '';
  const resolvedHeading =
    heading || `Compare related project pros${areaLabel ? ` in ${areaLabel}` : ''}`;
  const src = `${context}_pros`;

  const gridCols =
    categories.length >= 4
      ? 'sm:grid-cols-2'
      : categories.length === 3
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2';

  return (
    <section
      className="card p-6"
      aria-label={resolvedHeading}
      data-nosnippet=""
      data-monetization-pros=""
      data-monetization-context={context}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-brand-600">{eyebrow}</p>
          <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink sm:text-2xl">
            {resolvedHeading}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{subtext}</p>
        </div>
        {showBrowseAll && (
          <a
            href={buildPartnerGoPath('angi', {
              src,
              cat: 'general',
              city,
              state,
              citySlug,
              stateSlug,
              zip,
              size,
              slug,
              from: pathname,
            })}
            target="_blank"
            rel="sponsored noopener"
            onClick={() =>
              trackAffiliateClick('angi', {
                src,
                cat: 'general',
                city,
                state,
                size,
                slug,
              })
            }
            className="shrink-0 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600 no-underline hover:underline"
          >
            All home pros →
          </a>
        )}
      </div>

      <ul className={`mt-5 grid gap-3.5 ${gridCols}`}>
        {categories.map((cat) => {
          const href = buildPartnerGoPath('angi', {
            src,
            cat: cat.id,
            city,
            state,
            citySlug,
            stateSlug,
            zip,
            size,
            slug,
            from: pathname,
          });
          return (
            <li
              key={cat.id}
              className="flex flex-col justify-between border-2 border-charcoal-200 bg-surface p-4 transition hover:border-charcoal-900 hover:bg-white"
            >
              <div>
                <span className="chip bg-charcoal-900 text-brand-400">{cat.badge}</span>
                <h3 className="mt-2.5 text-base font-bold text-ink">{cat.publicLabel}</h3>
                <p className="mt-1 text-xs leading-relaxed text-charcoal-600">{cat.blurb}</p>
              </div>
              <div className="mt-4">
                <a
                  href={href}
                  target="_blank"
                  rel="sponsored noopener"
                  onClick={() =>
                    trackAffiliateClick('angi', {
                      src,
                      cat: cat.id,
                      city,
                      state,
                      size,
                      slug,
                    })
                  }
                  className="btn-secondary w-full justify-center text-xs"
                >
                  {cat.ctaLabel} →
                </a>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 border-t border-border pt-3 text-[11px] leading-relaxed text-muted">
        Affiliate partner links — we may earn a commission when you request quotes at no extra cost
        to you.{' '}
        <Link to="/disclosure" className="underline hover:text-brand-600">
          Advertising disclosure
        </Link>
        .
      </p>
    </section>
  );
}
