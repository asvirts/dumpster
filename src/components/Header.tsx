import { useState } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { buildPartnerGoPath } from '../lib/affiliates';
import { BRAND } from '../lib/constants';
import { Route as RootRoute } from '../routes/__root';
import { trackAffiliateClick, trackCallClick } from './PartnerQuoteBox';

const links = [
  { href: '/dumpster-rental', label: 'Locations' },
  { href: '/services', label: 'Services' },
  { href: '/sizes', label: 'Sizes' },
  { href: '/calculators', label: 'Calculators' },
  { href: '/guides', label: 'Guides' },
] as const;

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { monetization } = RootRoute.useLoaderData();

  const call = monetization.call;
  const primaryPartner = monetization.dumpsterPartners[0] ?? null;
  const headerGoHref = primaryPartner
    ? buildPartnerGoPath(primaryPartner.id, { src: 'header', from: pathname })
    : null;

  return (
    <header className="sticky top-0 z-40 bg-charcoal-900 text-white">
      <div className="hazard-bar" aria-hidden="true" />
      <div
        data-nosnippet=""
        className="container-page flex h-16 items-center justify-between gap-4"
      >
        <Link to="/" className="flex items-center gap-2.5 text-white no-underline hover:text-white">
          <img
            src="/logo-mark.svg"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 shadow-[2px_2px_0_0_#ffc800]"
            aria-hidden="true"
          />
          <span className="font-display text-base uppercase tracking-tight sm:text-lg">
            {BRAND.name}
          </span>
        </Link>
        <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                to={l.href}
                className={[
                  'px-3 py-2 font-mono text-xs font-semibold uppercase tracking-widest no-underline',
                  active
                    ? 'text-brand-400 underline decoration-2 underline-offset-8'
                    : 'text-charcoal-200 hover:text-brand-400',
                ].join(' ')}
              >
                {l.label}
              </Link>
            );
          })}
          <div className="ml-3 flex items-center gap-2">
            {call ? (
              <>
                <a
                  href={`tel:${call.phone}`}
                  onClick={() =>
                    trackCallClick({ partner: call.partner, src: 'header', path: pathname })
                  }
                  className="btn-primary px-4 py-2 text-xs"
                >
                  Call {call.displayPhone}
                </a>
                {primaryPartner && headerGoHref && (
                  <a
                    href={headerGoHref}
                    target="_blank"
                    rel="sponsored noopener"
                    onClick={() =>
                      trackAffiliateClick(primaryPartner.id, {
                        src: 'header',
                        cat: primaryPartner.id === 'angi' ? 'waste' : undefined,
                      })
                    }
                    className="btn-outline-light px-3 py-2 text-xs"
                  >
                    Get Quotes
                  </a>
                )}
              </>
            ) : primaryPartner && headerGoHref ? (
              <a
                href={headerGoHref}
                target="_blank"
                rel="sponsored noopener"
                onClick={() =>
                  trackAffiliateClick(primaryPartner.id, {
                    src: 'header',
                    cat: primaryPartner.id === 'angi' ? 'waste' : undefined,
                  })
                }
                className="btn-primary px-4 py-2 text-xs"
              >
                Get Free Quotes
              </a>
            ) : (
              <Link to="/search" rel="nofollow" className="btn-primary px-4 py-2 text-xs">
                Find dumpsters
              </Link>
            )}
          </div>
        </nav>
        <button
          type="button"
          id="nav-toggle"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex h-10 w-10 items-center justify-center border-2 border-charcoal-600 text-white sm:hidden"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label="Toggle menu"
        >
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 5.25a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75a.75.75 0 01-.75-.75zm0 5.25a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75a.75.75 0 01-.75-.75z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>
      {mobileOpen && (
        <div id="mobile-nav" data-nosnippet="" className="border-t-2 border-charcoal-700 sm:hidden">
          <nav className="container-page flex flex-col gap-1 py-4" aria-label="Mobile">
            {links.map((l) => {
              const active = pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  to={l.href}
                  onClick={() => setMobileOpen(false)}
                  className={[
                    'px-2 py-2.5 font-mono text-sm font-semibold uppercase tracking-widest no-underline',
                    active ? 'text-brand-400' : 'text-charcoal-200 hover:text-brand-400',
                  ].join(' ')}
                >
                  {l.label}
                </Link>
              );
            })}
            {call ? (
              <>
                <a
                  href={`tel:${call.phone}`}
                  onClick={() => {
                    trackCallClick({ partner: call.partner, src: 'header_mobile', path: pathname });
                    setMobileOpen(false);
                  }}
                  className="btn-primary mt-2"
                >
                  Call {call.displayPhone}
                </a>
                {primaryPartner && headerGoHref && (
                  <a
                    href={headerGoHref}
                    target="_blank"
                    rel="sponsored noopener"
                    onClick={() => {
                      trackAffiliateClick(primaryPartner.id, {
                        src: 'header_mobile',
                        cat: primaryPartner.id === 'angi' ? 'waste' : undefined,
                      });
                      setMobileOpen(false);
                    }}
                    className="btn-outline-light mt-2"
                  >
                    Get Quotes Online
                  </a>
                )}
              </>
            ) : primaryPartner && headerGoHref ? (
              <a
                href={headerGoHref}
                target="_blank"
                rel="sponsored noopener"
                onClick={() => {
                  trackAffiliateClick(primaryPartner.id, {
                    src: 'header_mobile',
                    cat: primaryPartner.id === 'angi' ? 'waste' : undefined,
                  });
                  setMobileOpen(false);
                }}
                className="btn-primary mt-2"
              >
                Get Free Quotes
              </a>
            ) : (
              <Link
                to="/search"
                rel="nofollow"
                onClick={() => setMobileOpen(false)}
                className="btn-primary mt-2"
              >
                Find dumpsters
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
