import { Link, useRouterState } from '@tanstack/react-router';
import {
  buildPartnerGoPath,
  getHomeWarrantyContextForGuide,
  type HomeWarrantyGuideContext,
} from '../lib/affiliates';
import { Route as RootRoute } from '../routes/__root';
import { trackAffiliateClick } from './PartnerQuoteBox';

export interface HomeWarrantyBoxProps {
  context: string;
  slug: string;
  city?: string;
  state?: string;
  size?: string;
  override?: HomeWarrantyGuideContext;
}

/**
 * Tasteful homeowner warranty callout backed by Choice Home Warranty CJ Affiliate links
 * (`12343503` primary "Avoid Unexpected Repairs" & `12337172` secondary homepage).
 * Renders only on eligible remodel/cleanout/homeowner guides when
 * `AFFILIATE_CHOICE_HOME_WARRANTY_URL` is configured (`monetization.warrantyCrossSellEnabled`).
 */
export function HomeWarrantyBox({
  context,
  slug,
  city,
  state,
  size,
  override,
}: HomeWarrantyBoxProps) {
  const { monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!monetization.warrantyCrossSellEnabled) return null;

  const copy = override ?? getHomeWarrantyContextForGuide(slug);
  if (!copy) return null;

  const src = `${context}_warranty`;
  const primaryHref = buildPartnerGoPath('choice-home-warranty', {
    src,
    city,
    state,
    size,
    slug,
    from: pathname,
  });
  const secondaryHref = buildPartnerGoPath('choice-home-warranty', {
    src,
    cat: 'homepage',
    city,
    state,
    size,
    slug,
    from: pathname,
  });

  return (
    <aside
      className="card p-6"
      aria-label={copy.heading}
      data-monetization-warranty=""
      data-monetization-context={context}
    >
      <div data-nosnippet="">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow text-brand-600">{copy.eyebrow}</p>
          <span className="chip bg-charcoal-900 text-brand-400">Home protection</span>
        </div>
        <h2 className="mt-2 font-display text-xl uppercase tracking-tight text-ink sm:text-2xl">
          {copy.heading}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{copy.blurb}</p>

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-charcoal-600">
          <li>✓ Heating, cooling &amp; water heaters</li>
          <li>✓ Kitchen &amp; laundry appliances</li>
          <li>✓ Plumbing &amp; electrical systems</li>
        </ul>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={primaryHref}
            target="_blank"
            rel="sponsored noopener"
            onClick={() =>
              trackAffiliateClick('choice-home-warranty', {
                src,
                cat: 'avoid-repairs',
                city,
                state,
                size,
                slug,
              })
            }
            className="btn-primary text-xs"
          >
            {copy.ctaLabel} →
          </a>
          <a
            href={secondaryHref}
            target="_blank"
            rel="sponsored noopener"
            onClick={() =>
              trackAffiliateClick('choice-home-warranty', {
                src,
                cat: 'homepage',
                city,
                state,
                size,
                slug,
              })
            }
            className="btn-secondary text-xs"
          >
            {copy.secondaryLabel} →
          </a>
        </div>

        <p className="mt-4 border-t border-border pt-3 text-[11px] leading-relaxed text-muted">
          Affiliate partner link to Choice Home Warranty — we may earn a referral fee when you request
          a free quote at no extra cost to you.{' '}
          <Link to="/disclosure" className="underline hover:text-brand-600">
            Advertising disclosure
          </Link>
          .
        </p>
      </div>
    </aside>
  );
}
