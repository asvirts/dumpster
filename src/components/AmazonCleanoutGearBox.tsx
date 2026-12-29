import { useId } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import {
  AMAZON_BROWSE_DEFAULT_QUERY,
  buildAmazonSearchUrl,
  getAmazonCleanoutGearForContext,
} from '../lib/amazon-gear';
import { trackEvent } from '../lib/analytics';
import { Route as RootRoute } from '../routes/__root';
import { trackAffiliateClick } from './PartnerQuoteBox';

export interface AmazonCleanoutGearBoxProps {
  context: string;
  /** Optional project/debris hint used to pick context-matched supplies (defaults to `slug`). */
  hint?: string;
  city?: string;
  state?: string;
  size?: string;
  slug?: string;
  heading?: string;
  subtext?: string;
  limit?: number;
}

/**
 * Contextual cleanout & dumpster-prep supplies callout linking directly to Amazon search pages.
 * Renders only when `AFFILIATE_AMAZON_TAG` is configured (`monetization.amazonGearEnabled`).
 * Never cloaks links through internal redirect routes and never displays hardcoded prices, ratings, or Amazon images.
 */
export function AmazonCleanoutGearBox({
  context,
  hint,
  city,
  state,
  size,
  slug,
  heading = 'Prep supplies to load your dumpster safely',
  subtext = 'Stock up on contractor-grade bags, cut-resistant gloves, load tarps, and nail cleanup tools before your roll-off arrives.',
  limit = 3,
}: AmazonCleanoutGearBoxProps) {
  const headingId = useId();
  const { monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!monetization.amazonGearEnabled || !monetization.amazonTag) return null;

  const amazonTag = monetization.amazonTag;
  const items = getAmazonCleanoutGearForContext(hint ?? slug, limit);
  if (items.length === 0) return null;

  const src = `${context}_amazon_gear`;
  const browseUrl = buildAmazonSearchUrl(AMAZON_BROWSE_DEFAULT_QUERY, amazonTag);
  const gridCols =
    items.length >= 3
      ? 'md:grid-cols-3'
      : items.length === 2
        ? 'sm:grid-cols-2'
        : 'grid-cols-1';

  const handleAmazonClick = (
    itemId: string,
    event: { isTrusted: boolean; type: string; button: number },
  ) => {
    if (!event.isTrusted) return;
    if (event.type === 'auxclick' && event.button !== 1) return;
    trackAffiliateClick('amazon', {
      src,
      cat: itemId,
      city,
      state,
      size,
      slug,
    });
    trackEvent('affiliate_click', {
      affiliate_network: 'amazon',
      partner: 'amazon',
      is_live_affiliate: true,
      amazon_tag: amazonTag,
      placement: src,
      category: itemId,
      city,
      state,
      size,
      slug,
      source_path: pathname,
    });
  };

  return (
    <section
      className="card p-6"
      aria-labelledby={headingId}
      data-nosnippet=""
      data-monetization-amazon-gear=""
      data-monetization-context={context}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-brand-600">Cleanout &amp; prep supplies · Amazon</p>
          <h2
            id={headingId}
            className="mt-1 font-display text-xl uppercase tracking-tight text-ink sm:text-2xl"
          >
            {heading}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{subtext}</p>
        </div>
        <a
          href={browseUrl}
          target="_blank"
          rel="sponsored noopener"
          data-affiliate-tracked="1"
          aria-label="Shop on Amazon for dumpster cleanout supplies"
          onClick={(e) => handleAmazonClick('browse_all', e)}
          onAuxClick={(e) => handleAmazonClick('browse_all', e)}
          className="shrink-0 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600 no-underline hover:underline"
        >
          Shop on Amazon <span aria-hidden="true">→</span>
        </a>
      </div>

      <ul className={`mt-5 grid gap-3.5 ${gridCols}`}>
        {items.map((item) => {
          const href = buildAmazonSearchUrl(item.query, amazonTag);
          return (
            <li
              key={item.id}
              className="flex flex-col justify-between border-2 border-charcoal-200 bg-surface p-4 transition hover:border-charcoal-900 hover:bg-white"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="chip bg-charcoal-900 text-brand-400">{item.badge}</span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-ink">{item.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-charcoal-600">{item.blurb}</p>
              </div>
              <div className="mt-4">
                <a
                  href={href}
                  target="_blank"
                  rel="sponsored noopener"
                  data-affiliate-tracked="1"
                  aria-label={`${item.ctaLabel} for ${item.name}`}
                  onClick={(e) => handleAmazonClick(item.id, e)}
                  onAuxClick={(e) => handleAmazonClick(item.id, e)}
                  className="btn-secondary w-full justify-center text-center text-xs"
                >
                  {item.ctaLabel} <span aria-hidden="true">→</span>
                </a>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 border-t border-border pt-3 text-[11px] leading-relaxed text-muted">
        As an Amazon Associate I earn from qualifying purchases. Direct Amazon links — check live
        pricing and availability directly on Amazon.{' '}
        <Link to="/disclosure" className="underline hover:text-brand-600">
          Advertising disclosure
        </Link>
        .
      </p>
    </section>
  );
}
