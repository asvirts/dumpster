import { createFileRoute, Link, notFound, useRouterState } from '@tanstack/react-router';
import {
  HeroQuoteCta,
  MobileMonetizationBar,
  PartnerQuoteBox,
  trackAffiliateClick,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { SearchForm } from '../../components/SearchForm';
import { buildPartnerGoPath } from '../../lib/affiliates';
import { getDefaultProjectCategories } from '../../lib/angi-links';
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
        ? `Compare ${operators.length} verified dumpster rental operator${operators.length === 1 ? '' : 's'} across ${state.name}${topCities ? `, including ${topCities}` : ''}. Pricing ranges, permit notes & free quotes.`
        : `Dumpster rental in ${state.name}: sizes, permit notes and pricing guidance while we expand local operator coverage.`,
    );
    return pageSeoHead({
      path: `/dumpster-rental/${state.slug}`,
      title,
      description,
      noIndex: operators.length === 0,
    });
  },
  component: StateDirectoryPage,
});

function StateDirectoryPage() {
  const { state, cities, operators } = Route.useLoaderData();
  const { siteUrl, monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const listed = cities.filter((c) => c.operatorCount > 0);
  const url = `${siteUrl}/dumpster-rental/${state.slug}`;
  const primaryPartner = monetization.dumpsterPartners[0] ?? null;

  const jsonLdItems = [
    itemListJsonLd(
      listed.map((city) => ({ name: city.name, url: `${url}/${city.slug}` })),
      `Dumpster rental cities in ${state.name}`,
    ),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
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
            <span className="text-brand-400">{state.name}</span>
          </nav>
          <p className="eyebrow mt-6 text-brand-400">{state.name}</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Dumpster rental in <span className="text-brand-500">{state.name}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Compare local roll-off operators across {state.name}, typical pricing ranges, driveway
            notes, and city-specific permit guidance.
          </p>
          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm key={state.slug} initialQ={state.name} />
          </div>
          <HeroQuoteCta
            context="state"
            label={`Get free quotes in ${state.name}`}
            state={state.abbr}
            stateSlug={state.slug}
          />
          <p className="mt-4 font-mono text-xs uppercase tracking-widest text-charcoal-400">
            {operators.length === 0
              ? `Compare dumpster quotes across ${state.name} below`
              : `${operators.length} verified operator${operators.length === 1 ? '' : 's'} across ${listed.length} cit${listed.length === 1 ? 'y' : 'ies'}`}
          </p>
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        <PartnerQuoteBox
          context="state"
          state={state.abbr}
          stateSlug={state.slug}
          locationLabel={state.name}
        />

        <section>
          <p className="eyebrow text-brand-600">Cities in {state.name}</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
            Browse by city
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cities.map((c) => (
              <li key={c.slug}>
                <Link
                  to="/dumpster-rental/$state/$city"
                  params={{ state: state.slug, city: c.slug }}
                  className="card block p-4 text-ink no-underline"
                >
                  <span className="block border-l-4 border-brand-500 pl-3">
                    <span className="block font-bold">{c.name}</span>
                    <span className="mt-0.5 block font-mono text-xs uppercase tracking-widest text-muted">
                      {c.operatorCount > 0
                        ? `${c.operatorCount} verified operator${c.operatorCount === 1 ? '' : 's'}`
                        : 'Get local quotes'}
                    </span>
                  </span>
                  <span className="mt-3 block font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
                    View city →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {operators.length > 0 && (
          <section>
            <p className="eyebrow text-brand-600">Verified haulers</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
              Operators serving {state.name}
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {operators.map((op) => (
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
                    {primaryPartner && (
                      <a
                        href={buildPartnerGoPath(primaryPartner.id, {
                          src: 'state_op',
                          state: state.abbr,
                          stateSlug: state.slug,
                          slug: op.slug,
                          from: pathname,
                        })}
                        target="_blank"
                        rel="sponsored noopener noreferrer"
                        onClick={() =>
                          trackAffiliateClick(primaryPartner.id, {
                            src: 'state_op',
                            cat: primaryPartner.id === 'angi' ? 'waste' : undefined,
                            state: state.abbr,
                            slug: op.slug,
                          })
                        }
                        className="btn-primary py-1.5 text-xs"
                      >
                        Get Free Quotes →
                      </a>
                    )}
                    <Link
                      to="/operator/$slug"
                      params={{ slug: op.slug }}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      View Specs
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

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
