import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import {
  HeroQuoteCta,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { SearchForm } from '../../components/SearchForm';
import { getDefaultProjectCategories } from '../../lib/angi-links';
import { hreflangLinks } from '../../lib/es';
import { getOperatorContact } from '../../lib/operator-contact';
import {
  breadcrumbJsonLd,
  itemListJsonLd,
  metaDescription,
  pageSeoHead,
  statePageTitle,
} from '../../lib/seo';
import { safeJsonLdStringify } from '../../lib/urls';
import { getStateData } from '../../server/public';
import { Route as RootRoute } from '../__root';

export const Route = createFileRoute('/_public/dumpster-rental/$state/')({
  loader: async ({ params }) => {
    const data = await getStateData({ data: { state: params.state } });
    if (!data) throw notFound();
    return data;
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { state, cities, operators } = loaderData;
    const listed = cities.filter((c) => c.operatorCount > 0);
    const topCities = listed
      .slice(0, 3)
      .map((c) => c.name)
      .join(', ');
    const title = statePageTitle(state.name, state.abbr, operators.length);
    const description = metaDescription(
      operators.length > 0
        ? `Compare ${operators.length} local dumpster rental operator${operators.length === 1 ? '' : 's'} across ${state.name}${topCities ? `, including ${topCities}` : ''}. Direct contacts, pricing ranges & permit notes.`
        : `Dumpster rental in ${state.name}: sizes, permit notes and pricing guidance while we expand local operator coverage.`,
    );
    const path = `/dumpster-rental/${state.slug}`;
    return pageSeoHead({
      path,
      title,
      description,
      noIndex: operators.length === 0,
      alternates: hreflangLinks(path),
    });
  },
  component: StateDirectoryPage,
});

function StateDirectoryPage() {
  const { state, cities, operators } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();
  const listed = cities.filter((c) => c.operatorCount > 0);
  const url = `${siteUrl}/dumpster-rental/${state.slug}`;

  const jsonLdItems = [
    itemListJsonLd(
      listed.map((city) => ({ name: city.name, url: `${url}/${city.slug}` })),
      `Dumpster rental cities in ${state.name}`,
    ),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Dumpster Rental', url: `${siteUrl}/dumpster-rental` },
      { name: state.name, url },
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
            <Link
              to="/dumpster-rental"
              className="text-charcoal-400 no-underline hover:text-brand-400"
            >
              Dumpster Rental
            </Link>
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">{state.name}</span>
          </nav>
          <p className="eyebrow mt-6 text-brand-400">{state.name}</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Dumpster rental in <span className="text-brand-500">{state.name}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Compare local roll-off operators across {state.name} with direct phone numbers,
            websites, typical pricing ranges, and city-specific permit guidance.
          </p>
          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm key={state.slug} initialQ={state.name} />
          </div>
          {operators.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a href="#state-operators" className="btn-primary">
                Browse {operators.length} Local Hauler{operators.length === 1 ? '' : 's'} ↓
              </a>
              <a href="#quotes" className="btn-outline-light">
                Compare Partner Quotes
              </a>
            </div>
          ) : (
            <HeroQuoteCta
              context="state"
              label={`Compare Partner Quotes in ${state.name}`}
              state={state.abbr}
              stateSlug={state.slug}
            />
          )}
          <p className="mt-4 font-mono text-xs uppercase tracking-widest text-charcoal-400">
            {operators.length === 0
              ? `Expanding direct local operator coverage across ${state.name}`
              : `${operators.length} local operator${operators.length === 1 ? '' : 's'}${listed.length > 0 ? ` across ${listed.length} active cit${listed.length === 1 ? 'y' : 'ies'}` : ` in ${state.name}`}`}
          </p>
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        {listed.length > 0 ? (
          <section id="state-cities">
            <p className="eyebrow text-brand-600">Active cities in {state.name}</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
              Browse by city
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {listed.map((c) => (
                <li key={c.slug}>
                  <article className="card group relative p-4 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                    <div className="border-l-4 border-brand-500 pl-3">
                      <h3 className="font-bold text-ink">
                        <Link
                          to="/dumpster-rental/$state/$city"
                          params={{ state: state.slug, city: c.slug }}
                          className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                        >
                          {c.name}
                          <span className="sr-only">, {state.abbr} dumpster rentals</span>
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
        ) : operators.length > 0 ? null : (
          <section className="card border-2 border-dashed border-charcoal-300 p-6">
            <p className="eyebrow text-brand-600">Directory coverage</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Expanding local operator profiles in {state.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              We haven’t published local direct hauler listings in {state.name} yet. In the
              meantime, use our size calculator or compare quotes from local pros via our partner
              network below.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link to="/sizes" hash="size-calculator" className="btn-secondary text-xs">
                Dumpster Size Calculator
              </Link>
              <Link to="/search" rel="nofollow" className="btn-secondary text-xs">
                Search Nearby Metros
              </Link>
            </div>
          </section>
        )}

        {operators.length > 0 && (
          <section id="state-operators" className="scroll-mt-24">
            <p className="eyebrow text-brand-600">Local haulers</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
              Operators serving {state.name}
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {operators.map((op) => {
                const contact = getOperatorContact(op);
                return (
                  <li key={op.slug} className="card flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-ink">
                            <Link
                              to="/operator/$slug"
                              params={{ slug: op.slug }}
                              className="text-ink no-underline hover:text-brand-600"
                            >
                              {op.name}
                            </Link>
                          </h3>
                          {op.hq && (
                            <p className="mt-1 font-mono text-xs uppercase tracking-wider text-muted">
                              {op.hq}
                            </p>
                          )}
                        </div>
                        {op.price && (
                          <p className="font-mono text-sm font-bold text-brand-600">{op.price}</p>
                        )}
                      </div>
                      {op.cityNames.length > 0 && (
                        <p className="mt-3 text-xs text-muted">
                          Serves: {op.cityNames.slice(0, 5).join(', ')}
                        </p>
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                      {contact.phone && (
                        <a href={contact.phone.href} className="btn-primary py-1.5 text-xs">
                          Call {contact.phone.display}
                          <span className="sr-only"> ({op.name})</span>
                        </a>
                      )}
                      {contact.website && (
                        <a
                          href={contact.website.href}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          className="btn-secondary py-1.5 text-xs"
                        >
                          Website<span className="sr-only"> for {op.name}</span>{' '}
                          <span aria-hidden="true">↗</span>
                        </a>
                      )}
                      <Link
                        to="/operator/$slug"
                        params={{ slug: op.slug }}
                        className={
                          contact.phone
                            ? 'btn-secondary py-1.5 text-xs'
                            : 'btn-primary py-1.5 text-xs'
                        }
                      >
                        View Profile<span className="sr-only"> for {op.name}</span>
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <PartnerQuoteBox
          context="state"
          variant={operators.length === 0 ? 'empty-area' : 'default'}
          state={state.abbr}
          stateSlug={state.slug}
          locationLabel={state.name}
        />

        <ProjectProsBox
          context="state"
          categories={getDefaultProjectCategories(4)}
          state={state.abbr}
          stateSlug={state.slug}
          heading={`Compare home project pros in ${state.name}`}
        />
      </div>

      <MobileMonetizationBar
        context="state"
        state={state.abbr}
        stateSlug={state.slug}
      />
    </>
  );
}
