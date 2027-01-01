import { Link, useRouterState } from '@tanstack/react-router';
import { BRAND } from '../lib/constants';
import { ES_HOME_PATH, spanishPathFor } from '../lib/es';
import { getAllServiceSpecs } from '../lib/services';
import { getRollOffSizeSpecs } from '../lib/sizes';

const popularCities = [
  { name: 'New York, NY', state: 'ny', city: 'new-york' },
  { name: 'Chicago, IL', state: 'il', city: 'chicago' },
  { name: 'Philadelphia, PA', state: 'pa', city: 'philadelphia' },
  { name: 'Washington, DC', state: 'dc', city: 'washington' },
  { name: 'Seattle, WA', state: 'wa', city: 'seattle' },
  { name: 'Columbus, OH', state: 'oh', city: 'columbus' },
  { name: 'Houston, TX', state: 'tx', city: 'houston' },
  { name: 'Dallas, TX', state: 'tx', city: 'dallas' },
  { name: 'Austin, TX', state: 'tx', city: 'austin' },
  { name: 'Miami, FL', state: 'fl', city: 'miami' },
  { name: 'Tampa, FL', state: 'fl', city: 'tampa' },
  { name: 'Los Angeles, CA', state: 'ca', city: 'los-angeles' },
  { name: 'Phoenix, AZ', state: 'az', city: 'phoenix' },
  { name: 'Atlanta, GA', state: 'ga', city: 'atlanta' },
  { name: 'Denver, CO', state: 'co', city: 'denver' },
  { name: 'Nashville, TN', state: 'tn', city: 'nashville' },
] as const;

const guides = [
  { name: 'How much do dumpster rentals cost', slug: 'how-much-do-dumpster-rentals-cost' },
  { name: 'Dumpster rental vs. junk removal', slug: 'dumpster-rental-vs-junk-removal' },
  { name: 'Bagster vs. dumpster rental', slug: 'bagster-vs-dumpster-rental' },
  { name: 'Dumpster trailer vs. roll-off', slug: 'dumpster-trailer-vs-roll-off' },
  { name: 'Waste Management vs. local haulers', slug: 'waste-management-vs-local-dumpster-rental' },
  { name: 'Dumpster size guide', slug: 'dumpster-size-guide' },
  { name: 'What can go in a dumpster', slug: 'what-can-go-in-a-dumpster' },
  { name: 'Permit overview', slug: 'dumpster-permits-overview' },
] as const;

export function Footer() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <footer className="mt-16 bg-charcoal-900 text-charcoal-200">
      <div className="hazard-bar" aria-hidden="true" />
      <div
        data-nosnippet=""
        className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div>
          <Link to="/" className="flex items-center gap-2.5 text-white no-underline hover:text-white">
            <img
              src="/logo-mark.svg"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 shadow-[2px_2px_0_0_#ffc800]"
              aria-hidden="true"
            />
            <span className="font-display text-lg uppercase tracking-tight">{BRAND.name}</span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-charcoal-300">{BRAND.tagline}.</p>
          <p className="mt-4 font-mono text-xs uppercase tracking-widest text-charcoal-400">
            Local pricing · Permit notes · Quote comparison
          </p>
          <p className="mt-4 text-sm">
            <a
              href={spanishPathFor(pathname) ?? ES_HOME_PATH}
              hrefLang="es"
              lang="es"
              className="font-semibold text-white no-underline hover:text-brand-400"
            >
              En Español →
            </a>
          </p>
        </div>
        <nav aria-label="Popular cities">
          <p className="eyebrow text-brand-400">Popular cities</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {popularCities.map((c) => (
              <li key={`${c.state}-${c.city}`}>
                <Link
                  to="/dumpster-rental/$state/$city"
                  params={{ state: c.state, city: c.city }}
                  className="text-charcoal-300 no-underline hover:text-brand-400"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm">
            <Link
              to="/dumpster-rental"
              className="font-semibold text-white no-underline hover:text-brand-400"
            >
              All states &amp; cities →
            </Link>
          </p>
        </nav>
        <nav aria-label="Dumpster services">
          <p className="eyebrow text-brand-400">Services</p>
          <ul className="mt-4 space-y-2 text-sm">
            {getAllServiceSpecs().map((svc) => (
              <li key={svc.slug}>
                <Link
                  to="/services/$slug"
                  params={{ slug: svc.slug }}
                  className="text-charcoal-300 no-underline hover:text-brand-400"
                >
                  {svc.shortLabel}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/services"
                className="font-semibold text-white no-underline hover:text-brand-400"
              >
                All services →
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Dumpster sizes">
          <p className="eyebrow text-brand-400">Sizes</p>
          <ul className="mt-4 space-y-2 text-sm">
            {getRollOffSizeSpecs().map((s) => (
              <li key={s.slug}>
                <Link
                  to="/sizes/$slug"
                  params={{ slug: s.slug }}
                  className="text-charcoal-300 no-underline hover:text-brand-400"
                >
                  {s.yards} yard dumpster rental
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/sizes/$slug"
                params={{ slug: '2-yard' }}
                className="text-charcoal-300 no-underline hover:text-brand-400"
              >
                2 yard dumpster rental
              </Link>
            </li>
            <li>
              <Link
                to="/sizes"
                hash="commercial-sizes"
                className="text-charcoal-300 no-underline hover:text-brand-400"
              >
                2–8 yard commercial bins
              </Link>
            </li>
            <li>
              <Link
                to="/sizes"
                className="font-semibold text-white no-underline hover:text-brand-400"
              >
                All sizes (2–40 yd) →
              </Link>
            </li>
          </ul>
          <p className="eyebrow mt-6 text-brand-400">Calculators</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link
                to="/calculators/cubic-yard-calculator"
                className="text-charcoal-300 no-underline hover:text-brand-400"
              >
                Cubic yard calculator
              </Link>
            </li>
            <li>
              <Link
                to="/calculators/dumpster-weight-calculator"
                className="text-charcoal-300 no-underline hover:text-brand-400"
              >
                Dumpster &amp; shingle weight
              </Link>
            </li>
            <li>
              <Link
                to="/calculators"
                className="font-semibold text-white no-underline hover:text-brand-400"
              >
                All calculators →
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Guides and legal">
          <p className="eyebrow text-brand-400">Guides</p>
          <ul className="mt-4 space-y-2 text-sm">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link
                  to="/guides/$slug"
                  params={{ slug: g.slug }}
                  className="text-charcoal-300 no-underline hover:text-brand-400"
                >
                  {g.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/guides"
                className="font-semibold text-white no-underline hover:text-brand-400"
              >
                All guides →
              </Link>
            </li>
          </ul>
          <p className="eyebrow mt-6 text-brand-400">Company &amp; legal</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/about" className="text-charcoal-300 no-underline hover:text-brand-400">
                About us
              </Link>
            </li>
            <li>
              <Link to="/disclosure" className="text-charcoal-300 no-underline hover:text-brand-400">
                Affiliate disclosure
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="text-charcoal-300 no-underline hover:text-brand-400">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="text-charcoal-300 no-underline hover:text-brand-400">
                Terms of use
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div data-nosnippet="" className="border-t border-charcoal-700 py-5">
        <div className="container-page space-y-2 text-center font-mono text-xs text-charcoal-400">
          <p>
            © {new Date().getFullYear()} {BRAND.name} · Dumpster rental specs, permit guidance, and
            partner quote comparison.
          </p>
          <p className="text-[11px] text-charcoal-400">
            Disclosure: {BRAND.name} participates in affiliate and pay-per-call partner programs and
            may earn a commission when you request quotes or book through partner links at no extra
            cost to you. As an Amazon Associate I earn from qualifying purchases.
          </p>
        </div>
      </div>
    </footer>
  );
}
