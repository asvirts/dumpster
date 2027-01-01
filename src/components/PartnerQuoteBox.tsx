import { useState } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { buildPartnerGoPath, type AffiliatePartnerId } from '../lib/affiliates';
import {
  paidCampaignFromAttribution,
  readAttribution,
  trackEvent,
  trackUetEvent,
} from '../lib/analytics';
import { PARTNER_QUOTE_PROJECT_PILLS } from '../lib/angi-links';
import { Route as RootRoute } from '../routes/__root';

type GtagFn = (...args: unknown[]) => void;

function gtagEvent(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: GtagFn }).gtag;
  if (typeof gtag === 'function') gtag('event', name, params);
}

export function trackAffiliateClick(
  partner: AffiliatePartnerId | 'amazon',
  ctx: {
    src?: string;
    cat?: string;
    city?: string;
    state?: string;
    size?: string;
    slug?: string;
  } = {},
) {
  gtagEvent('affiliate_click', {
    partner,
    src: ctx.src,
    category: ctx.cat,
    city: ctx.city,
    state: ctx.state,
    size: ctx.size,
    slug: ctx.slug,
  });
}

export function trackCallClick(ctx: {
  partner?: string;
  src?: string;
  path?: string;
  city?: string;
  state?: string;
  size?: string;
  slug?: string;
} = {}) {
  const attr = readAttribution();
  const paidCampaign = paidCampaignFromAttribution(attr);
  const sourceBucket = paidCampaign ? 'paid' : 'organic';

  gtagEvent('call_cta_click', {
    partner: ctx.partner ?? 'pay_per_call',
    src: ctx.src,
    city: ctx.city,
    state: ctx.state,
    size: ctx.size,
    slug: ctx.slug,
    source_bucket: sourceBucket,
    paid_campaign: paidCampaign,
  });

  trackEvent('call_cta_click', {
    partner: ctx.partner ?? 'pay_per_call',
    placement: ctx.src,
    city: ctx.city,
    state: ctx.state,
    source_bucket: sourceBucket,
    source_path: ctx.path ?? window.location.pathname,
  });

  trackUetEvent('call_click', {
    event_category: 'pay_per_call',
    event_label: ctx.city || ctx.src || 'call',
  });

  if (typeof window === 'undefined') return;
  const payload = JSON.stringify({
    partner: ctx.partner ?? 'pay_per_call',
    src: ctx.src,
    path: ctx.path ?? window.location.pathname,
    city: ctx.city,
    state: ctx.state,
    size: ctx.size,
    slug: ctx.slug,
    sourceBucket,
    paidCampaign,
    msclkid: attr.msclkid,
    utmSource: attr.utm_source,
    utmMedium: attr.utm_medium,
    utmCampaign: attr.utm_campaign,
    utmTerm: attr.utm_term,
  });

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon('/api/track-call', payload);
      return;
    }
    void fetch('/api/track-call', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
  } catch {
    /* best-effort tracking */
  }
}

function PhoneIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z"
        clipRule="evenodd"
      />
    </svg>
  );
}

const QUICK_SIZES = [
  { value: '10', label: '10 yd' },
  { value: '15', label: '15 yd' },
  { value: '20', label: '20 yd', popular: true },
  { value: '30', label: '30 yd' },
  { value: '40', label: '40 yd' },
] as const;

export interface PartnerQuoteBoxProps {
  id?: string;
  context:
    | 'home'
    | 'city'
    | 'state'
    | 'search'
    | 'operator'
    | 'compare'
    | 'guide'
    | 'service'
    | 'size'
    | 'calculator';
  city?: string;
  state?: string;
  citySlug?: string;
  stateSlug?: string;
  zip?: string;
  size?: string;
  slug?: string;
  operatorName?: string;
  locationLabel?: string;
  variant?: 'default' | 'compact' | 'empty-area';
  /** Show the related project quote links (roofing, decks and so on). */
  showProjectPills?: boolean;
}

export function PartnerQuoteBox({
  id = 'quotes',
  context,
  city,
  state,
  citySlug,
  stateSlug,
  zip,
  size,
  slug,
  operatorName,
  locationLabel,
  variant = 'default',
  showProjectPills = true,
}: PartnerQuoteBoxProps) {
  const { monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [pickedSize, setPickedSize] = useState<string>(size?.trim() ?? '');

  const call = monetization.call;
  const partners = monetization.dumpsterPartners;
  if (!call && partners.length === 0) return null;

  const activeSize = size?.trim() || pickedSize;
  const showSizePicker =
    !size &&
    variant !== 'compact' &&
    context !== 'operator' &&
    context !== 'compare';

  const areaLabel =
    locationLabel || (city && state ? `${city}, ${state}` : city || state || '');

  let eyebrow = 'Partner quote network';
  let heading = `Compare Multiple Local Quotes${areaLabel ? ` in ${areaLabel}` : ''}`;
  let subtext =
    'Want competing bids at once? Compare availability, container sizes, and quotes from local pros through our third-party partner network.';

  if (variant === 'empty-area') {
    eyebrow = 'Partner quote network';
    heading = `Compare Local Quotes${areaLabel ? ` in ${areaLabel}` : ''}`;
    subtext = `We don’t have direct directory profiles in ${areaLabel || 'this market'} yet. Request competing quotes from local pros through our partner network below.`;
  } else if (context === 'operator' && operatorName) {
    eyebrow = 'Optional · Partner network';
    heading = 'Compare Multiple Local Quotes (Partner Network)';
    subtext = `Prefer competing quotes from multiple haulers${areaLabel ? ` in ${areaLabel}` : ''} instead of calling ${operatorName} directly? Use our third-party partner network to compare availability and bids.`;
  } else if (context === 'size' && activeSize) {
    eyebrow = `${activeSize}-yard · Partner quote network`;
    heading = `Compare Multiple ${activeSize}-Yard Quotes`;
    subtext =
      'Enter your ZIP code through our partner network to compare local container availability, tonnage caps, and flat-rate quotes.';
  } else if (context === 'guide') {
    eyebrow = 'Partner quote network';
    heading = 'Compare Multiple Local Dumpster Quotes';
    subtext =
      'Pick your container size to request competing quotes from local pros through our third-party partner network.';
  } else if (context === 'service') {
    eyebrow = 'Partner quote network';
    heading = 'Compare Multiple Local Dumpster Quotes';
    subtext =
      'Check container availability, weight allowances, and competing flat-rate quotes near you through our partner network.';
  }

  return (
    <section
      id={id || undefined}
      className="card overflow-hidden p-0"
      aria-label={heading}
      data-nosnippet=""
      data-monetization-box=""
      data-monetization-context={context}
    >
      <div className="hazard-bar" aria-hidden="true" />
      <div className="space-y-4 p-6">
        <div>
          <p className="eyebrow text-brand-600">{eyebrow}</p>
          <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink sm:text-2xl">
            {heading}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtext}</p>
        </div>

        {showSizePicker && (
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
              Optional · select container size
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Container size">
              {QUICK_SIZES.map((s) => {
                const selected = pickedSize === s.value;
                return (
                  <button
                    key={s.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPickedSize(selected ? '' : s.value)}
                    className={[
                      'cursor-pointer border-2 px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-wide transition',
                      selected
                        ? 'border-charcoal-900 bg-charcoal-900 text-brand-400'
                        : 'border-charcoal-200 bg-surface text-charcoal-700 hover:border-charcoal-900 hover:bg-white',
                    ].join(' ')}
                  >
                    {s.label}
                    {'popular' in s && s.popular && !selected && (
                      <span className="ml-1 text-[10px] text-brand-600">★</span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                aria-pressed={pickedSize === ''}
                onClick={() => setPickedSize('')}
                className={[
                  'cursor-pointer border-2 px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-wide transition',
                  pickedSize === ''
                    ? 'border-charcoal-900 bg-charcoal-900 text-white'
                    : 'border-charcoal-200 bg-surface text-charcoal-600 hover:border-charcoal-900 hover:bg-white',
                ].join(' ')}
              >
                Any size
              </button>
            </div>
          </div>
        )}

        {call && (
          <div className="border-2 border-charcoal-900 bg-charcoal-900 p-4 text-white">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-400">
              Fastest option · speak with a specialist
            </p>
            <a
              href={`tel:${call.phone}`}
              onClick={() =>
                trackCallClick({
                  partner: call.partner,
                  src: `${context}_box`,
                  path: pathname,
                  city,
                  state,
                  size: activeSize || undefined,
                  slug,
                })
              }
              className="btn-primary mt-2.5 w-full justify-center"
            >
              <PhoneIcon />
              <span>
                {call.label} · {call.displayPhone}
              </span>
            </a>
            <p className="mt-2 text-center font-mono text-[11px] text-charcoal-300">
              {call.hours}
            </p>
          </div>
        )}

        {partners.length === 1 && variant !== 'compact' && (
          <div className="space-y-3">
            {(() => {
              const partner = partners[0];
              const href = buildPartnerGoPath(partner.id, {
                src: context,
                city,
                state,
                citySlug,
                stateSlug,
                zip,
                size: activeSize || undefined,
                slug,
                from: pathname,
              });
              const dynamicLabel =
                context === 'operator'
                  ? 'Compare Multiple Local Quotes'
                  : activeSize
                    ? `Compare Free ${activeSize}-Yard Quotes${areaLabel ? ` in ${areaLabel}` : ''}`
                    : areaLabel
                      ? `Compare Partner Quotes in ${areaLabel}`
                      : partner.ctaLabel;

              return (
                <>
                  <a
                    href={href}
                    target="_blank"
                    rel="sponsored noopener"
                    onClick={() =>
                      trackAffiliateClick(partner.id, {
                        src: context,
                        cat: partner.id === 'angi' ? 'waste' : undefined,
                        city,
                        state,
                        size: activeSize || undefined,
                        slug,
                      })
                    }
                    className={[
                      call ? 'btn-secondary' : 'btn-primary',
                      'w-full justify-center text-center',
                    ].join(' ')}
                  >
                    {dynamicLabel} →
                  </a>
                  <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[11px] text-charcoal-600">
                    <li>✓ Free quotes, no obligation</li>
                    <li>✓ Local haulers &amp; pros</li>
                    <li>✓ ZIP-matched in under 60 sec</li>
                  </ul>
                </>
              );
            })()}
          </div>
        )}

        {(partners.length > 1 || (partners.length > 0 && variant === 'compact')) && (
          <div className={variant === 'compact' ? 'flex flex-wrap gap-2.5' : 'space-y-3'}>
            {partners.map((partner, idx) => {
              const href = buildPartnerGoPath(partner.id, {
                src: context,
                city,
                state,
                citySlug,
                stateSlug,
                zip,
                size: activeSize || undefined,
                slug,
                from: pathname,
              });
              const isPrimaryBtn = !call && idx === 0;

              if (variant === 'compact') {
                return (
                  <a
                    key={partner.id}
                    href={href}
                    target="_blank"
                    rel="sponsored noopener"
                    onClick={() =>
                      trackAffiliateClick(partner.id, {
                        src: context,
                        cat: partner.id === 'angi' ? 'waste' : undefined,
                        city,
                        state,
                        size: activeSize || undefined,
                        slug,
                      })
                    }
                    className={isPrimaryBtn ? 'btn-primary' : 'btn-secondary'}
                  >
                    {partner.ctaLabel} →
                  </a>
                );
              }

              return (
                <div
                  key={partner.id}
                  className="flex flex-col gap-3 border-2 border-charcoal-200 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-ink">{partner.publicTitle}</span>
                      <span className="chip bg-charcoal-900 text-brand-400">
                        {partner.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-charcoal-600">
                      {partner.blurb}
                    </p>
                  </div>
                  <a
                    href={href}
                    target="_blank"
                    rel="sponsored noopener"
                    onClick={() =>
                      trackAffiliateClick(partner.id, {
                        src: context,
                        cat: partner.id === 'angi' ? 'waste' : undefined,
                        city,
                        state,
                        size: activeSize || undefined,
                        slug,
                      })
                    }
                    className={[
                      isPrimaryBtn ? 'btn-primary' : 'btn-secondary',
                      'shrink-0 whitespace-nowrap text-xs',
                    ].join(' ')}
                  >
                    {partner.ctaLabel} →
                  </a>
                </div>
              );
            })}
          </div>
        )}

        {showProjectPills && monetization.projectCrossSellEnabled && variant !== 'compact' && (
          <div className="border-t border-border pt-3.5" data-monetization-project-pills="">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
              Also hiring pros for your project?
            </p>
            <ul
              className="mt-2 flex flex-wrap gap-1.5"
              aria-label="Compare free quotes for related project contractors"
            >
              {PARTNER_QUOTE_PROJECT_PILLS.map((pill) => {
                const pillSrc = `${context}_pill`;
                return (
                  <li key={pill.cat}>
                    <a
                      href={buildPartnerGoPath('angi', {
                        src: pillSrc,
                        cat: pill.cat,
                        city,
                        state,
                        citySlug,
                        stateSlug,
                        zip,
                        size: activeSize || undefined,
                        slug,
                        from: pathname,
                      })}
                      target="_blank"
                      rel="sponsored noopener"
                      onClick={() =>
                        trackAffiliateClick('angi', {
                          src: pillSrc,
                          cat: pill.cat,
                          city,
                          state,
                          size: activeSize || undefined,
                          slug,
                        })
                      }
                      className="inline-flex items-center gap-1 border-2 border-charcoal-200 bg-surface px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-charcoal-800 no-underline transition hover:border-charcoal-900 hover:bg-brand-50 hover:text-brand-700"
                    >
                      <span>{pill.label}</span>
                      <span aria-hidden="true" className="text-brand-600">
                        →
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <p className="border-t border-border pt-3 text-[11px] leading-relaxed text-muted">
          Partner referrals and quote calls may earn Find A Dumpster a commission at no extra cost
          to you.{' '}
          <Link to="/disclosure" className="underline hover:text-brand-600">
            Advertising disclosure
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

export interface HeroQuoteCtaProps {
  context: string;
  label?: string;
  city?: string;
  state?: string;
  citySlug?: string;
  stateSlug?: string;
  size?: string;
  slug?: string;
  /** Prefer scrolling to #quotes instead of direct clickout when multiple online partners are active */
  fallbackAnchor?: string;
  className?: string;
}

/**
 * Direct hero-level conversion button(s). When a single online partner is configured (e.g. Angi),
 * links straight to `/go/$partner` to eliminate extra scroll-and-click friction.
 */
export function HeroQuoteCta({
  context,
  label,
  city,
  state,
  citySlug,
  stateSlug,
  size,
  slug,
  fallbackAnchor = '#quotes',
  className = 'mt-4 flex flex-wrap items-center gap-3',
}: HeroQuoteCtaProps) {
  const { monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const call = monetization.call;
  const partners = monetization.dumpsterPartners;
  const primaryPartner = partners[0] ?? null;

  if (!call && !primaryPartner) return null;

  const src = `${context}_hero`;
  const ctaText = label || 'Compare Partner Quotes';

  return (
    <div data-nosnippet="" className={className}>
      {call && (
        <a
          href={`tel:${call.phone}`}
          onClick={() =>
            trackCallClick({
              partner: call.partner,
              src,
              path: pathname,
              city,
              state,
              size,
              slug,
            })
          }
          className="btn-primary"
        >
          <PhoneIcon />
          <span>Call {call.displayPhone} for Quotes</span>
        </a>
      )}
      {primaryPartner && partners.length === 1 ? (
        <a
          href={buildPartnerGoPath(primaryPartner.id, {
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
            trackAffiliateClick(primaryPartner.id, {
              src,
              cat: primaryPartner.id === 'angi' ? 'waste' : undefined,
              city,
              state,
              size,
              slug,
            })
          }
          className={call ? 'btn-outline-light' : 'btn-primary'}
        >
          {ctaText} →
        </a>
      ) : primaryPartner ? (
        <a href={fallbackAnchor} className={call ? 'btn-outline-light' : 'btn-primary'}>
          {ctaText}
        </a>
      ) : null}
    </div>
  );
}

export interface InlineQuoteStripProps {
  context: string;
  heading?: string;
  subtext?: string;
  ctaLabel?: string;
  city?: string;
  state?: string;
  citySlug?: string;
  stateSlug?: string;
  size?: string;
  slug?: string;
}

/**
 * Compact above-the-fold or sticky-sidebar quote bar for guides and city sidebars.
 */
export function InlineQuoteStrip({
  context,
  heading = 'Compare free local dumpster quotes',
  subtext = 'Check live availability and flat-rate pricing from local haulers.',
  ctaLabel,
  city,
  state,
  citySlug,
  stateSlug,
  size,
  slug,
}: InlineQuoteStripProps) {
  const { monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const call = monetization.call;
  const primaryPartner = monetization.dumpsterPartners[0] ?? null;
  if (!call && !primaryPartner) return null;

  const src = `${context}_inline`;

  return (
    <aside
      className="border-2 border-charcoal-900 bg-white p-4 shadow-[4px_4px_0_0_#121417]"
      aria-label={heading}
    >
      <div data-nosnippet="">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-600">
              Partner quote network
            </p>
            <p className="mt-0.5 font-display text-base uppercase tracking-tight text-ink">
              {heading}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{subtext}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {call && (
              <a
                href={`tel:${call.phone}`}
                onClick={() =>
                  trackCallClick({
                    partner: call.partner,
                    src,
                    path: pathname,
                    city,
                    state,
                    size,
                    slug,
                  })
                }
                className="btn-primary whitespace-nowrap text-xs"
              >
                <PhoneIcon />
                <span>{call.displayPhone}</span>
              </a>
            )}
            {primaryPartner && (
              <a
                href={buildPartnerGoPath(primaryPartner.id, {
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
                  trackAffiliateClick(primaryPartner.id, {
                    src,
                    cat: primaryPartner.id === 'angi' ? 'waste' : undefined,
                    city,
                    state,
                    size,
                    slug,
                  })
                }
                className={[
                  call ? 'btn-secondary' : 'btn-primary',
                  'whitespace-nowrap text-xs',
                ].join(' ')}
              >
                {ctaLabel || primaryPartner.ctaLabel} →
              </a>
            )}
          </div>
        </div>
        <p className="mt-2.5 text-[10px] text-muted">
          Affiliate partner link ·{' '}
          <Link to="/disclosure" className="underline hover:text-brand-600">
            Disclosure
          </Link>
        </p>
      </div>
    </aside>
  );
}

export interface JunkRemovalCalloutProps {
  context: string;
  slug?: string;
  city?: string;
  state?: string;
  size?: string;
}

export function JunkRemovalCallout({
  context,
  slug,
  city,
  state,
  size,
}: JunkRemovalCalloutProps) {
  const { monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const junkPartners = monetization.junkPartners;
  if (junkPartners.length === 0) return null;

  return (
    <aside
      className="border-2 border-charcoal-900 bg-brand-50 p-5 shadow-[4px_4px_0_0_#121417]"
      aria-label="Full-service junk removal alternative"
    >
      <div data-nosnippet="">
        <p className="eyebrow text-brand-700">Small cleanout option</p>
        <h3 className="mt-1 font-display text-lg uppercase tracking-tight text-ink">
          Only have a few bulky items? Skip the dumpster
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-charcoal-700">
          For single-item pickups, furniture, or garage cleanouts that don’t fill a roll-off bin,
          full-service junk removal can cost less than renting a container.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {junkPartners.map((partner, idx) => (
            <a
              key={`${partner.id}-${idx}`}
              href={buildPartnerGoPath(partner.id, {
                src: `${context}_junk`,
                cat: partner.id === 'angi' ? 'waste' : undefined,
                city,
                state,
                size,
                slug,
                from: pathname,
              })}
              target="_blank"
              rel="sponsored noopener"
              onClick={() =>
                trackAffiliateClick(partner.id, {
                  src: `${context}_junk`,
                  cat: partner.id === 'angi' ? 'waste' : undefined,
                  city,
                  state,
                  size,
                  slug,
                })
              }
              className={idx === 0 ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
            >
              {partner.ctaLabel} →
            </a>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted">
          Affiliate partner link ·{' '}
          <Link to="/disclosure" className="underline hover:text-brand-600">
            Disclosure
          </Link>
        </p>
      </div>
    </aside>
  );
}

export interface MobileMonetizationBarProps {
  context: string;
  city?: string;
  state?: string;
  citySlug?: string;
  stateSlug?: string;
  size?: string;
  slug?: string;
  /** The page has our own quote form: point the button there instead of at a partner. */
  hasQuoteForm?: boolean;
}

export function MobileMonetizationBar({
  context,
  hasQuoteForm,
  city,
  state,
  citySlug,
  stateSlug,
  size,
  slug,
}: MobileMonetizationBarProps) {
  const { monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const call = monetization.call;
  const primaryPartner = monetization.dumpsterPartners[0] ?? null;

  if (!call && !primaryPartner && !hasQuoteForm) return null;

  const onlineHref = primaryPartner
    ? buildPartnerGoPath(primaryPartner.id, {
        src: `${context}_mobile_bar`,
        city,
        state,
        citySlug,
        stateSlug,
        size,
        slug,
        from: pathname,
      })
    : null;

  return (
    <div
      data-nosnippet=""
      className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-charcoal-900 bg-charcoal-900 p-3 sm:hidden"
    >
      <div className="flex gap-2">
        {call && (
          <a
            href={`tel:${call.phone}`}
            onClick={() =>
              trackCallClick({
                partner: call.partner,
                src: `${context}_mobile_bar`,
                path: pathname,
                city,
                state,
                size,
                slug,
              })
            }
            className="btn-primary flex-1 justify-center text-center text-xs"
          >
            <PhoneIcon />
            <span>
              {primaryPartner || hasQuoteForm ? 'Call for Quote' : `Call ${call.displayPhone}`}
            </span>
          </a>
        )}
        {hasQuoteForm && (
          <a
            href="#get-quote"
            className={
              call
                ? 'btn-secondary flex-1 bg-white text-center text-xs'
                : 'btn-primary flex-1 text-center text-xs'
            }
          >
            Get a Quote
          </a>
        )}
        {!hasQuoteForm && primaryPartner && onlineHref && (
          <a
            href={onlineHref}
            target="_blank"
            rel="sponsored noopener"
            onClick={() =>
              trackAffiliateClick(primaryPartner.id, {
                src: `${context}_mobile_bar`,
                cat: primaryPartner.id === 'angi' ? 'waste' : undefined,
                city,
                state,
                size,
                slug,
              })
            }
            className={
              call
                ? 'btn-secondary flex-1 bg-white text-center text-xs'
                : 'btn-primary flex-1 text-center text-xs'
            }
          >
            {call ? 'Get Quotes Online' : 'Compare Free Quotes →'}
          </a>
        )}
      </div>
    </div>
  );
}
