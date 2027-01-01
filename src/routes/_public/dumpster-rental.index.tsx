import { createFileRoute, Link } from '@tanstack/react-router';
import {
  HeroQuoteCta,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { SearchForm } from '../../components/SearchForm';
import { getDefaultProjectCategories } from '../../lib/angi-links';
import { hreflangLinks } from '../../lib/es';
import {
  breadcrumbJsonLd,
  itemListJsonLd,
  metaDescription,
  pageSeoHead,
} from '../../lib/seo';
import { safeJsonLdStringify } from '../../lib/urls';
import { getDirectoryIndexData } from '../../server/public';
import { Route as RootRoute } from '../__root';

export const Route = createFileRoute('/_public/dumpster-rental/')({
  loader: async () => getDirectoryIndexData(),
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    const stateCount = loaderData?.states.length ?? 0;
    const totalOperators =
      loaderData?.states.reduce((sum, s) => sum + s.operatorCount, 0) ?? 0;
    const title =
      stateCount > 0
        ? `Dumpster Rental by State & City (${stateCount} States) | FindADumpster`
        : 'Dumpster Rental Directory by State & City | FindADumpster';
    const description = metaDescription(
      totalOperators > 0
        ? `Browse ${totalOperators} verified local dumpster rental operators across ${stateCount} U.S. states. Compare direct phone numbers, container sizes, local pricing ranges & permit rules.`
        : 'Browse verified local roll-off dumpster rental companies by state and city. Compare direct contacts, pricing ranges, container sizes, and local permit guidance.',
    );
    return pageSeoHead({
      path: '/dumpster-rental',
      title,
      description,
      alternates: hreflangLinks('/dumpster-rental'),
    });
  },
  component: DumpsterRentalIndexPage,
});

function DumpsterRentalIndexPage() {
  const { states, topCities } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();
  const pageUrl = `${siteUrl}/dumpster-rental`;
  const totalOperators = states.reduce((sum, s) => sum + s.operatorCount, 0);
  const totalCities = states.reduce((sum, s) => sum + s.cityCount, 0);

  const jsonLdItems = [
    ...(states.length > 0
      ? [
          itemListJsonLd(
            states.map((s) => ({
              name: `${s.name} Dumpster Rentals`,
              url: `${siteUrl}/dumpster-rental/${s.slug}`,
            })),
            'Dumpster rental directory by U.S. state',
          ),
        ]
      : []),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Dumpster Rental', url: pageUrl },
    ]),
  ];

  return (
    <>
      {jsonLdItems.map((item, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(item) }}
        />
      ))}

      <div className="border-b-2 border-charcoal-900 bg-charcoal-900 py-12 text-white">
        <div className="container-page">
          <nav
            aria-label="Breadcrumb"
            className="font-mono text-xs uppercase tracking-widest text-charcoal-400"
          >
            <Link to="/" className="text-charcoal-400 no-underline hover:text-brand-400">
              Home
            </Link>
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">Dumpster Rental</span>
          </nav>
          <p className="eyebrow mt-6 text-brand-400">U.S. Directory</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Dumpster rental <span className="text-brand-500">by state &amp; city</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Compare verified local roll-off haulers with direct phone numbers, published pricing
            ranges, container sizes, and municipal permit notes across the United States.
          </p>
          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm />
          </div>
          <HeroQuoteCta context="state" label="Compare Free Local Dumpster Quotes" />
          {states.length > 0 && (
            <p className="mt-4 font-mono text-xs uppercase tracking-widest text-charcoal-400">
              {totalOperators.toLocaleString()} verified operator
              {totalOperators === 1 ? '' : 's'} across {states.length} state
              {states.length === 1 ? '' : 's'}
              {totalCities > 0 ? ` and ${totalCities.toLocaleString()} active cities` : ''}
            </p>
          )}
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        {states.length > 0 && (
          <section id="states">
            <p className="eyebrow text-brand-600">Browse by state</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
              States with verified local haulers
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {states.map((s) => (
                <li key={s.slug}>
                  <article className="card group relative p-4 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                    <div className="border-l-4 border-brand-500 pl-3">
                      <h3 className="font-bold text-ink">
                        <Link
                          to="/dumpster-rental/$state"
                          params={{ state: s.slug }}
                          className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                        >
                          {s.name}
                          <span className="sr-only"> dumpster rentals</span>
                        </Link>
                      </h3>
                      <p className="mt-0.5 font-mono text-xs uppercase tracking-widest text-muted">
                        {s.operatorCount} operator{s.operatorCount === 1 ? '' : 's'}
                        {s.cityCount > 0
                          ? ` · ${s.cityCount} cit${s.cityCount === 1 ? 'y' : 'ies'}`
                          : ''}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="mt-3 block font-mono text-xs font-semibold uppercase tracking-widest text-brand-600"
                    >
                      View {s.abbr} →
                    </span>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        )}

        {topCities.length > 0 && (
          <section id="top-cities">
            <p className="eyebrow text-brand-600">Top metros</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
              Popular cities with verified operators
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {topCities.map((c) => (
                <li key={c.id}>
                  <article className="card group relative p-4 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                    <div className="border-l-4 border-charcoal-900 pl-3">
                      <h3 className="font-bold text-ink">
                        <Link
                          to="/dumpster-rental/$state/$city"
                          params={{ state: c.stateSlug, city: c.slug }}
                          className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                        >
                          {c.name}, {c.state}
                          <span className="sr-only"> dumpster rentals</span>
                        </Link>
                      </h3>
                      <p className="mt-0.5 font-mono text-xs uppercase tracking-widest text-muted">
                        {c.operatorCount} listed operator{c.operatorCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="mt-3 block font-mono text-xs font-semibold uppercase tracking-widest text-brand-600"
                    >
                      View city →
                    </span>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="card p-6">
          <p className="eyebrow text-brand-600">Plan your rental</p>
          <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
            Sizing, pricing &amp; specialty guides
          </h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/sizes" className="btn-secondary text-xs">
              Dumpster Sizes (2–40 yd)
            </Link>
            <Link to="/services" className="btn-secondary text-xs">
              Dumpster Services
            </Link>
            <Link to="/calculators" className="btn-secondary text-xs">
              Cubic Yard &amp; Weight Calculators
            </Link>
            <Link to="/guides" className="btn-secondary text-xs">
              Pricing &amp; Permit Guides
            </Link>
          </div>
        </section>

        <PartnerQuoteBox context="state" />

        <ProjectProsBox
          context="state"
          categories={getDefaultProjectCategories(4)}
          heading="Compare home project pros near you"
        />
      </div>

      <MobileMonetizationBar context="state" />
    </>
  );
}
