import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import {
  HeroQuoteCta,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { VerifiedBadgeEmbed } from '../../components/VerifiedBadgeEmbed';
import { getProjectCategoriesForMaterials } from '../../lib/angi-links';
import { MATERIALS, SIZE_GUIDE } from '../../lib/constants';
import { formatCurrency, formatDate } from '../../lib/geo';
import {
  breadcrumbJsonLd,
  operatorJsonLd,
  operatorPageDescription,
  operatorPageTitle,
  pageSeoHead,
} from '../../lib/seo';
import { safeJsonLdStringify } from '../../lib/urls';
import { getOperatorData } from '../../server/public';
import { Route as RootRoute } from '../__root';

type OperatorSearch = {
  zip?: string;
  size?: string;
  material?: string;
};

export const Route = createFileRoute('/_public/operator/$slug')({
  validateSearch: (search: Record<string, unknown>): OperatorSearch => ({
    zip: typeof search.zip === 'string' ? search.zip : undefined,
    size: typeof search.size === 'string' ? search.size : undefined,
    material: typeof search.material === 'string' ? search.material : undefined,
  }),
  loader: async ({ params }) => {
    const data = await getOperatorData({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { op, areaAverage, sizes, otherOperators, primaryCity } = loaderData;
    const hqCity = op.hqCity ?? primaryCity?.name ?? null;
    const hqState = op.hqState ?? primaryCity?.state ?? null;
    const title = operatorPageTitle({
      name: op.name,
      hqCity,
      hqState,
      minPrice: op.pricingMin,
    });
    const description = operatorPageDescription({
      name: op.name,
      hqCity,
      hqState,
      pricingMin: op.pricingMin,
      pricingMax: op.pricingMax,
      areaAverage,
      sizes,
      otherOperatorCount: otherOperators.length,
      sameDayCapable: op.sameDayCapable,
      drivewaySuitable: op.drivewaySuitable,
      description: op.description,
    });
    return pageSeoHead({
      path: `/operator/${op.slug}`,
      title,
      description,
    });
  },
  component: OperatorPage,
});

function OperatorPage() {
  const {
    op,
    hasPublishedPrice,
    areaAverage,
    sizes,
    materials,
    cities,
    primaryCity,
    otherOperators,
  } = Route.useLoaderData();
  const search = Route.useSearch();
  const { siteUrl } = RootRoute.useLoaderData();

  const priceLabel = hasPublishedPrice
    ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
    : 'Request quote for pricing';

  const jsonLdItems = [
    operatorJsonLd({
      name: op.name,
      pricingMin: op.pricingMin,
      pricingMax: op.pricingMax,
      areaServed: cities.map((c) => c.label),
      description: op.description,
      phone: op.phone,
      website: op.website,
      hqCity: op.hqCity,
      hqState: op.hqState,
      slug: op.slug,
      siteUrl,
    }),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      ...(primaryCity
        ? [
            {
              name: primaryCity.stateName,
              url: `${siteUrl}/dumpster-rental/${primaryCity.stateSlug}`,
            },
            {
              name: primaryCity.name,
              url: `${siteUrl}/dumpster-rental/${primaryCity.stateSlug}/${primaryCity.slug}`,
            },
          ]
        : []),
      { name: op.name, url: `${siteUrl}/operator/${op.slug}` },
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

      <div className="border-b-2 border-charcoal-900 bg-charcoal-900 py-10 text-white">
        <div className="container-page">
          <nav
            aria-label="Breadcrumb"
            className="font-mono text-xs uppercase tracking-widest text-charcoal-400"
          >
            <Link to="/" className="text-charcoal-400 no-underline hover:text-brand-400">
              Home
            </Link>
            {primaryCity && (
              <>
                <span className="mx-2 text-charcoal-600">/</span>
                <Link
                  to="/dumpster-rental/$state"
                  params={{ state: primaryCity.stateSlug }}
                  className="text-charcoal-400 no-underline hover:text-brand-400"
                >
                  {primaryCity.stateName}
                </Link>
                <span className="mx-2 text-charcoal-600">/</span>
                <Link
                  to="/dumpster-rental/$state/$city"
                  params={{ state: primaryCity.stateSlug, city: primaryCity.slug }}
                  className="text-charcoal-400 no-underline hover:text-brand-400"
                >
                  {primaryCity.name}
                </Link>
              </>
            )}
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">{op.name}</span>
          </nav>
          <div className="mt-5 flex flex-wrap items-start justify-between gap-6">
            <div>
              <h1 className="font-display text-3xl uppercase tracking-tight sm:text-5xl">
                {op.name}
              </h1>
              <p className="mt-3 font-mono text-xs uppercase tracking-widest text-charcoal-300">
                {[op.hqCity, op.hqState].filter(Boolean).join(', ') || 'United States'}
              </p>
              <div className="mt-4">
                <VerifiedBadge
                  lastVerifiedAt={op.verificationStatus === 'verified' ? op.lastVerifiedAt : null}
                  isBroker={op.isBroker}
                  isDemo={op.isDemo}
                />
              </div>
              {op.updatedAt && (
                <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                  Data updated {formatDate(op.updatedAt)}
                </p>
              )}
            </div>
            <div className="border-2 border-charcoal-600 bg-charcoal-800 p-4 text-right">
              <p className="font-mono text-2xl font-bold text-brand-400">{priceLabel}</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                {hasPublishedPrice
                  ? 'Published price · confirm all-in quote'
                  : 'Prices not published by company'}
              </p>
              {!hasPublishedPrice && areaAverage && primaryCity && (
                <p className="mt-2 font-mono text-[11px] text-charcoal-300">
                  {primaryCity.name} area average: {formatCurrency(areaAverage.avgMin)}–
                  {formatCurrency(areaAverage.avgMax)} ({areaAverage.companies} local)
                </p>
              )}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <HeroQuoteCta
              context="operator"
              label="Compare Free Quotes"
              city={primaryCity?.name ?? op.hqCity ?? undefined}
              state={primaryCity?.state ?? op.hqState ?? undefined}
              citySlug={primaryCity?.slug}
              stateSlug={primaryCity?.stateSlug}
              size={search.size}
              slug={op.slug}
            />
            {primaryCity && (
              <Link
                to="/dumpster-rental/$state/$city"
                params={{ state: primaryCity.stateSlug, city: primaryCity.slug }}
                className="btn-outline-light mt-4"
              >
                All {primaryCity.name} options
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="container-page grid gap-10 py-10 pb-24 sm:pb-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-10">
          {op.description && (
            <section>
              <p className="eyebrow text-brand-600">About</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Meet the operator
              </h2>
              <p className="mt-3 leading-relaxed text-charcoal-700">{op.description}</p>
            </section>
          )}

          <section>
            <p className="eyebrow text-brand-600">Fleet</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Sizes offered
            </h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {sizes.map((s) => (
                <li key={s} className="card flex items-start gap-4 p-4">
                  <p className="font-display text-4xl text-brand-500">
                    {s}
                    <span className="font-mono text-sm font-semibold uppercase text-muted">yd</span>
                  </p>
                  <p className="pt-1 text-sm text-charcoal-600">
                    {SIZE_GUIDE[s] ?? 'Roll-off dumpster'}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <p className="eyebrow text-brand-600">Accepted loads</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Materials accepted
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {materials.map((id) => {
                const label = MATERIALS.find((m) => m.id === id)?.label ?? id;
                return (
                  <li
                    key={id}
                    className="chip border-2 border-charcoal-900 bg-white px-3 py-1.5 text-charcoal-800"
                  >
                    {label}
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <p className="eyebrow text-brand-600">Spec sheet</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Pricing &amp; placement
            </h2>
            <dl className="mt-5 divide-y-2 divide-charcoal-100 border-2 border-charcoal-900 bg-white shadow-[4px_4px_0_0_#121417]">
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Pricing notes
                </dt>
                <dd className="text-sm text-charcoal-800">
                  {op.pricingNotes ||
                    'Request a quote for an all-in estimate including delivery and dump fees.'}
                </dd>
              </div>
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Included tonnage
                </dt>
                <dd className="font-mono text-sm font-semibold text-ink">
                  {op.includedTonnage != null ? `~${op.includedTonnage} tons` : '—'}
                </dd>
              </div>
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Overage rate
                </dt>
                <dd className="font-mono text-sm font-semibold text-ink">
                  {op.overageRate != null ? `~${formatCurrency(op.overageRate)}/ton` : '—'}
                </dd>
              </div>
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Driveway suitable
                </dt>
                <dd className="text-sm text-charcoal-800">
                  <span className="font-mono font-semibold text-ink">
                    {op.drivewaySuitable ? 'Yes' : 'Limited / ask'}
                  </span>
                  {op.drivewayNotes && (
                    <span className="mt-1 block text-muted">{op.drivewayNotes}</span>
                  )}
                </dd>
              </div>
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Same-day capable
                </dt>
                <dd className="font-mono text-sm font-semibold text-ink">
                  {op.sameDayCapable ? 'Yes (when available)' : 'Not listed'}
                </dd>
              </div>
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Verification
                </dt>
                <dd className="text-sm text-charcoal-800">
                  <span className="font-mono font-semibold uppercase text-ink">
                    {op.verificationStatus}
                  </span>
                  {op.lastVerifiedAt && (
                    <span className="text-muted">
                      {' '}
                      · Last verified {formatDate(op.lastVerifiedAt)}
                    </span>
                  )}
                  {op.insuranceVerified && (
                    <span className="text-muted"> · Insurance signals reviewed</span>
                  )}
                  {op.licenseNotes && (
                    <span className="mt-1 block text-muted">
                      License notes: {op.licenseNotes}
                    </span>
                  )}
                </dd>
              </div>
              {op.updatedAt && (
                <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                    Last updated
                  </dt>
                  <dd className="font-mono text-sm font-semibold text-ink">
                    {formatDate(op.updatedAt)}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {cities.length > 0 && (
            <section>
              <p className="eyebrow text-brand-600">Coverage</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Service areas
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {cities.map((c) => (
                  <li key={`${c.stateSlug}-${c.slug}`}>
                    <Link
                      to="/dumpster-rental/$state/$city"
                      params={{ state: c.stateSlug, city: c.slug }}
                      className="chip bg-charcoal-100 px-3 py-1.5 text-charcoal-700 no-underline hover:bg-brand-50 hover:text-brand-700"
                    >
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {otherOperators.length > 0 && primaryCity && (
            <section>
              <p className="eyebrow text-brand-600">Compare local options</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Other operators in {primaryCity.name}
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {otherOperators.map((other) => (
                  <li key={other.slug} className="card p-4">
                    <Link
                      to="/operator/$slug"
                      params={{ slug: other.slug }}
                      className="font-bold text-ink no-underline hover:text-brand-600"
                    >
                      {other.name}
                    </Link>
                    <p className="mt-1 font-mono text-xs text-muted">
                      {other.price ?? 'Request quote'}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <VerifiedBadgeEmbed
            operatorName={op.name}
            operatorUrl={`${siteUrl}/operator/${op.slug}`}
          />
          <ProjectProsBox
            context="operator"
            categories={getProjectCategoriesForMaterials(materials, 4)}
            city={primaryCity?.name ?? op.hqCity ?? undefined}
            state={primaryCity?.state ?? op.hqState ?? undefined}
            citySlug={primaryCity?.slug}
            stateSlug={primaryCity?.stateSlug}
            size={search.size}
            slug={op.slug}
          />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <PartnerQuoteBox
            context="operator"
            operatorName={op.name}
            slug={op.slug}
            city={primaryCity?.name ?? op.hqCity ?? undefined}
            state={primaryCity?.state ?? op.hqState ?? undefined}
            citySlug={primaryCity?.slug}
            stateSlug={primaryCity?.stateSlug}
            zip={search.zip}
            size={search.size}
          />
          <div className="card p-5">
            <div
              className="hazard-bar -mx-5 -mt-5 mb-4 w-[calc(100%+2.5rem)]"
              aria-hidden="true"
            />
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-ink">
              Tips before you book
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm text-charcoal-700 marker:text-brand-500">
              <li>Confirm all-in price (delivery, rental days, tonnage, overage).</li>
              <li>Ask about permit responsibility for street placement.</li>
              <li>Share driveway width and surface type for residential drops.</li>
            </ul>
            <p className="mt-4 font-mono text-xs uppercase tracking-widest">
              <Link to="/guides/$slug" params={{ slug: 'dumpster-size-guide' }}>
                Size guide
              </Link>
              {' · '}
              <Link to="/guides/$slug" params={{ slug: 'dumpster-permits-overview' }}>
                Permits
              </Link>
            </p>
          </div>
        </aside>
      </div>

      <MobileMonetizationBar
        context="operator"
        city={primaryCity?.name ?? op.hqCity ?? undefined}
        state={primaryCity?.state ?? op.hqState ?? undefined}
        citySlug={primaryCity?.slug}
        stateSlug={primaryCity?.stateSlug}
        size={search.size}
        slug={op.slug}
      />
    </>
  );
}
