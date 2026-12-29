import { Link, useRouterState } from '@tanstack/react-router';
import {
  buildPartnerGoPath,
  getGarveeProductsForContext,
} from '../lib/affiliates';
import { Route as RootRoute } from '../routes/__root';
import { trackAffiliateClick } from './PartnerQuoteBox';

export interface DiyHaulingGearBoxProps {
  context: string;
  /** Optional project/debris hint used to pick the best-matched GARVEE gear (defaults to `slug`). */
  hint?: string;
  city?: string;
  state?: string;
  citySlug?: string;
  stateSlug?: string;
  size?: string;
  slug?: string;
  heading?: string;
  subtext?: string;
  limit?: number;
}

/**
 * Contextual DIY hauling, loading & teardown gear callout backed by GARVEE CJ Affiliate links.
 * Renders when `AFFILIATE_GARVEE_URL` is configured (`monetization.gearCrossSellEnabled`).
 */
export function DiyHaulingGearBox({
  context,
  hint,
  city,
  state,
  citySlug,
  stateSlug,
  size,
  slug,
  heading = 'Speed up loading & teardown around your dumpster',
  subtext = 'Cut hauling time on cleanouts, yard brush, and concrete demo with heavy-duty GARVEE dump trailers, carts, tarps, hand trucks, and demo hammers.',
  limit = 3,
}: DiyHaulingGearBoxProps) {
  const { monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!monetization.gearCrossSellEnabled) return null;

  const products = getGarveeProductsForContext(hint ?? slug, limit);
  if (products.length === 0) return null;

  const src = `${context}_gear`;
  const gridCols =
    products.length >= 3
      ? 'md:grid-cols-3'
      : products.length === 2
        ? 'sm:grid-cols-2'
        : 'grid-cols-1';

  return (
    <section
      className="card p-6"
      aria-label={heading}
      data-nosnippet=""
      data-monetization-gear=""
      data-monetization-context={context}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-brand-600">DIY hauling &amp; demo gear · GARVEE</p>
          <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink sm:text-2xl">
            {heading}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{subtext}</p>
        </div>
        <a
          href={buildPartnerGoPath('garvee', {
            src,
            city,
            state,
            citySlug,
            stateSlug,
            size,
            slug,
            from: pathname,
          })}
          target="_blank"
          rel="sponsored noopener"
          onClick={() =>
            trackAffiliateClick('garvee', {
              src,
              city,
              state,
              size,
              slug,
            })
          }
          className="shrink-0 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600 no-underline hover:underline"
        >
          Browse GARVEE gear →
        </a>
      </div>

      <ul className={`mt-5 grid gap-3.5 ${gridCols}`}>
        {products.map((product) => {
          const href = buildPartnerGoPath('garvee', {
            src,
            cat: product.id,
            city,
            state,
            citySlug,
            stateSlug,
            size,
            slug,
            from: pathname,
          });
          return (
            <li
              key={product.id}
              className="flex flex-col justify-between border-2 border-charcoal-200 bg-surface p-4 transition hover:border-charcoal-900 hover:bg-white"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="chip bg-charcoal-900 text-brand-400">{product.badge}</span>
                  <span className="font-mono text-sm font-bold text-ink">{product.price}</span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-ink">{product.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-charcoal-600">{product.blurb}</p>
              </div>
              <div className="mt-4">
                <a
                  href={href}
                  target="_blank"
                  rel="sponsored noopener"
                  onClick={() =>
                    trackAffiliateClick('garvee', {
                      src,
                      cat: product.id,
                      city,
                      state,
                      size,
                      slug,
                    })
                  }
                  className="btn-secondary w-full justify-center text-center text-xs"
                >
                  {product.ctaLabel} →
                </a>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 border-t border-border pt-3 text-[11px] leading-relaxed text-muted">
        Affiliate partner links to GARVEE — prices approximate; we may earn a commission on
        qualifying purchases at no extra cost to you.{' '}
        <Link to="/disclosure" className="underline hover:text-brand-600">
          Advertising disclosure
        </Link>
        .
      </p>
    </section>
  );
}
