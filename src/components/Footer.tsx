import { Link } from '@tanstack/react-router';
import { BRAND, DUMPSTER_SIZES } from '../lib/constants';

const popularCities = [
  { name: 'Houston, TX', state: 'tx', city: 'houston' },
  { name: 'Dallas, TX', state: 'tx', city: 'dallas' },
  { name: 'Austin, TX', state: 'tx', city: 'austin' },
  { name: 'Miami, FL', state: 'fl', city: 'miami' },
  { name: 'Orlando, FL', state: 'fl', city: 'orlando' },
  { name: 'Tampa, FL', state: 'fl', city: 'tampa' },
  { name: 'Los Angeles, CA', state: 'ca', city: 'los-angeles' },
  { name: 'Phoenix, AZ', state: 'az', city: 'phoenix' },
  { name: 'Atlanta, GA', state: 'ga', city: 'atlanta' },
  { name: 'Denver, CO', state: 'co', city: 'denver' },
] as const;

const guides = [
  { name: 'Dumpster size guide', slug: 'dumpster-size-guide' },
  { name: 'Dumpster rental cost factors', slug: 'dumpster-rental-cost-factors' },
  { name: 'What can go in a dumpster', slug: 'what-can-go-in-a-dumpster' },
  { name: 'Residential vs. commercial', slug: 'residential-vs-commercial' },
  { name: 'Permit overview', slug: 'dumpster-permits-overview' },
] as const;

export function Footer() {
  return (
    <footer className="mt-16 bg-charcoal-900 text-charcoal-200">
      <div className="hazard-bar" aria-hidden="true" />
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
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
        </div>
        <nav aria-label="Popular cities">
          <p className="eyebrow text-brand-400">Popular cities</p>
          <ul className="mt-4 grid grid-cols-1 gap-2 text-sm">
            {popularCities.map((c) => (
              <li key={`${c.state}-${c.city}`}>
                <Link
                  to="/dumpster-rental/$state/$city"
                  params={{ state: c.state, city: c.city }}
                  className="text-charcoal-300 no-underline hover:text-brand-400"
                >
                  Dumpster rental {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Dumpster sizes">
          <p className="eyebrow text-brand-400">Sizes</p>
          <ul className="mt-4 space-y-2 text-sm">
            {DUMPSTER_SIZES.map((s) => (
              <li key={s}>
                <Link
                  to="/search"
                  search={{ size: String(s) }}
                  className="text-charcoal-300 no-underline hover:text-brand-400"
                >
                  {s} yard dumpster rental
                </Link>
              </li>
            ))}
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
      <div className="border-t border-charcoal-700 py-5">
        <div className="container-page space-y-2 text-center font-mono text-xs text-charcoal-400">
          <p>
            © {new Date().getFullYear()} {BRAND.name} · Dumpster rental specs, permit guidance, and
            partner quote comparison.
          </p>
          <p className="text-[11px] text-charcoal-500">
            Disclosure: {BRAND.name} participates in affiliate and pay-per-call partner programs and
            may earn a commission when you request quotes or book through partner links at no extra
            cost to you.
          </p>
        </div>
      </div>
    </footer>
  );
}
