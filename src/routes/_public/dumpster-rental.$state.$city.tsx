import { createFileRoute, Link, notFound, useRouterState } from '@tanstack/react-router';
import { DiyHaulingGearBox } from '../../components/DiyHaulingGearBox';
import { MapView } from '../../components/MapView';
import { OperatorCard } from '../../components/OperatorCard';
import {
  HeroQuoteCta,
  InlineQuoteStrip,
  JunkRemovalCallout,
  MobileMonetizationBar,
  PartnerQuoteBox,
  trackAffiliateClick,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { SearchForm } from '../../components/SearchForm';
import { buildPartnerGoPath } from '../../lib/affiliates';
import { getDefaultProjectCategories } from '../../lib/angi-links';
import { MATERIALS } from '../../lib/constants';
import { formatCurrency } from '../../lib/geo';
import {
  breadcrumbJsonLd,
  cityPageDescription,
  cityPageTitle,
  faqJsonLd,
  itemListJsonLd,
  operatorPriceRange,
  pageSeoHead,
} from '../../lib/seo';
import { sizeSlugForYards } from '../../lib/sizes';
import { stateName } from '../../lib/states';
import { safeJsonLdStringify } from '../../lib/urls';
import { getCityData } from '../../server/public';
import { Route as RootRoute } from '../__root';

export const Route = createFileRoute('/_public/dumpster-rental/$state/$city')({
  loader: async ({ params }) => {
    const data = await getCityData({
      data: { state: params.state, city: params.city },
    });
    if (!data) throw notFound();
    return data;
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { city, operators: ops } = loaderData;
    const priceRange = operatorPriceRange(ops);
    const title = cityPageTitle(city.name, city.state, {
      operatorCount: ops.length,
      minPrice: priceRange?.min ?? null,
      pricingNotes: city.typicalPricingNotes,
    });
    const description = cityPageDescription({
      cityName: city.name,
      state: city.state,
      operatorCount: ops.length,
      priceRange,
      pricingNotes: city.typicalPricingNotes,
      hasSameDay: ops.some((o) => Boolean(o.sameDayCapable)),
    });
    return pageSeoHead({
      path: `/dumpster-rental/${city.stateSlug}/${city.slug}`,
      title,
      description,
      noIndex: ops.length === 0,
    });
  },
  component: CityPage,
});

function CityPage() {
  const { city, operators: ops, nearby } = Route.useLoaderData();
  const { siteUrl, monetization } = RootRoute.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const markers = ops
    .filter((o) => o.hqLat != null && o.hqLng != null)
    .map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      lat: o.hqLat as number,
      lng: o.hqLng as number,
    }));

  const priceRange = operatorPriceRange(ops);
  const availableSizes = [...new Set(ops.flatMap((o) => o.sizes))].sort((a, b) => a - b);
  const availableMaterials = [...new Set(ops.flatMap((o) => o.materials))];
  const sameDayCount = ops.filter((o) => Boolean(o.sameDayCapable)).length;
  const drivewayCount = ops.filter((o) => Boolean(o.drivewaySuitable)).length;

  const observedPriceLead = priceRange
    ? `Verified local haulers in ${city.name} publish rates starting from ${formatCurrency(priceRange.min)} to ${formatCurrency(priceRange.max)} depending on container size and included tonnage. `
    : '';

  const faqs = [
    {
      question: `How much does dumpster rental cost in ${city.name}?`,
      answer:
        observedPriceLead +
        (city.typicalPricingNotes ||
          `Pricing in ${city.name} varies by size, weight, dump fees, and rental length. Compare ranges on local operator profiles and always confirm an all-in quote before booking.`),
    },
    {
      question: `Do I need a permit for a dumpster in ${city.name}?`,
      answer:
        city.localPermitSummary ||
        `Street placement in ${city.name} often requires a municipal right-of-way permit. Private driveway placement is usually simpler — confirm with the city and your operator.`,
    },
    ...(ops.length > 0
      ? [
          {
            question: `What dumpster sizes and delivery options are available in ${city.name}?`,
            answer: `Verified haulers in ${city.name} offer ${availableSizes.length > 0 ? `${availableSizes.join(', ')} yard` : '10–40 yard'} roll-off dumpsters${drivewayCount > 0 ? `, including ${drivewayCount} driveway-safe option${drivewayCount === 1 ? '' : 's'}` : ''}${sameDayCount > 0 ? ` and ${sameDayCount} hauler${sameDayCount === 1 ? '' : 's'} with same-day delivery when available` : ''}. Request a direct quote to confirm live inventory for your ZIP code.`,
          },
        ]
      : []),
    {
      question: 'What dumpster size should I rent?',
      answer:
        'Most residential cleanouts and remodels use 10–20 yard roll-offs. Roofing, heavy debris, and large construction jobs may need 20–40 yards or dedicated concrete/dirt boxes. See our size guide for project-based recommendations.',
    },
    {
      question: `What should I know before delivery in ${city.name}?`,
      answer:
        city.specialRules ||
        `Share driveway width, overhead clearance, and placement preference with the operator. Ask about plywood protection, weight limits, and prohibited materials before the drop.`,
    },
  ];

  const jsonLdItems = [
    itemListJsonLd(
      ops.map((o) => ({
        name: o.name,
        url: `${siteUrl}/operator/${o.slug}`,
      })),
      `Dumpster rentals in ${city.name}, ${city.state}`,
    ),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: stateName(city.state), url: `${siteUrl}/dumpster-rental/${city.stateSlug}` },
      {
        name: city.name,
        url: `${siteUrl}/dumpster-rental/${city.stateSlug}/${city.slug}`,
      },
    ]),
    faqJsonLd(faqs),
  ];

  const primaryPartner = monetization.dumpsterPartners[0] ?? null;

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
              to="/dumpster-rental/$state"
              params={{ state: city.stateSlug }}
              className="text-charcoal-400 no-underline hover:text-brand-400"
            >
              {stateName(city.state)}
            </Link>
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">{city.name}</span>
          </nav>
          <p className="eyebrow mt-6 text-brand-400">
            {city.name}, {city.state}
          </p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Dumpster rental in <span className="text-brand-500">{city.name}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Verified local operators with transparent pricing ranges, driveway notes, and
            city-specific permit guidance.
          </p>
          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm key={city.id} initialQ={`${city.name}, ${city.state}`} />
          </div>
          <HeroQuoteCta
            context="city"
            label={`Get free quotes in ${city.name}`}
            city={city.name}
            state={city.state}
            citySlug={city.slug}
            stateSlug={city.stateSlug}
          />
          <p className="mt-4 font-mono text-xs uppercase tracking-widest text-charcoal-400">
            {ops.length === 0
              ? `Compare dumpster quotes in ${city.name}, ${city.state} below`
              : `${ops.length} local operator${ops.length === 1 ? '' : 's'} listed · compare specs & quotes`}
          </p>
        </div>
      </div>

      <div className="container-page grid gap-10 py-10 pb-24 sm:pb-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-10">
          <section className="grid gap-5 sm:grid-cols-2">
            <div className="card p-6">
              <p className="eyebrow text-brand-600">Spec 01</p>
              <h2 className="mt-2 font-display text-xl uppercase tracking-tight text-ink">
                Local pricing snapshot
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-charcoal-700">
                {city.typicalPricingNotes ||
                  'Pricing varies by size, weight, and dump fees. Compare ranges on operator profiles and always confirm an all-in quote.'}
              </p>
            </div>
            <div className="card p-6">
              <p className="eyebrow text-brand-600">Spec 02</p>
              <h2 className="mt-2 font-display text-xl uppercase tracking-tight text-ink">
                Permit notes
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-charcoal-700">
                {city.localPermitSummary ||
                  'Street placement often requires a municipal right-of-way permit. Private driveway placement is usually simpler — confirm with your city and the operator.'}
              </p>
            </div>
          </section>

          {city.specialRules && (
            <section className="border-2 border-charcoal-900 bg-hazard shadow-[4px_4px_0_0_#121417]">
              <div className="hazard-bar" aria-hidden="true" />
              <div className="p-6">
                <h2 className="font-display text-xl uppercase tracking-tight text-charcoal-900">
                  Local tips
                </h2>
                <p className="mt-2 text-sm font-medium leading-relaxed text-charcoal-900">
                  {city.specialRules}
                </p>
              </div>
            </section>
          )}

          <PartnerQuoteBox
            context="city"
            city={city.name}
            state={city.state}
            citySlug={city.slug}
            stateSlug={city.stateSlug}
          />

          {ops.length > 0 && (
            <section className="card p-6">
              <p className="eyebrow text-brand-600">Side-by-side comparison</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Compare verified {city.name} haulers
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="border-2 border-charcoal-200 bg-surface p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
                    Published range
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-ink">
                    {priceRange
                      ? `${formatCurrency(priceRange.min)}–${formatCurrency(priceRange.max)}`
                      : 'Quote-based'}
                  </p>
                </div>
                <div className="border-2 border-charcoal-200 bg-surface p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
                    Sizes locally
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-ink">
                    {availableSizes.length >= 2
                      ? `${availableSizes[0]}–${availableSizes[availableSizes.length - 1]} yd`
                      : availableSizes.length === 1
                        ? `${availableSizes[0]} yd`
                        : '10–40 yd'}
                  </p>
                </div>
                <div className="border-2 border-charcoal-200 bg-surface p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
                    Driveway-safe
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-ink">
                    {drivewayCount} of {ops.length}
                  </p>
                </div>
                <div className="border-2 border-charcoal-200 bg-surface p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
                    Same-day
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-ink">
                    {sameDayCount > 0 ? `${sameDayCount} hauler${sameDayCount === 1 ? '' : 's'}` : 'Call to confirm'}
                  </p>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full border-2 border-charcoal-900 text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-charcoal-900 bg-charcoal-900 font-mono text-xs uppercase tracking-wider text-white">
                      <th className="px-3 py-2.5">Hauler</th>
                      <th className="px-3 py-2.5">Price range</th>
                      <th className="px-3 py-2.5">Sizes</th>
                      <th className="px-3 py-2.5">Driveway</th>
                      <th className="px-3 py-2.5">Same-day</th>
                      {primaryPartner && <th className="px-3 py-2.5 text-right">Quotes</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {ops.map((op) => (
                      <tr key={op.id} className="bg-white">
                        <td className="px-3 py-2.5 font-semibold text-ink">
                          <Link
                            to="/operator/$slug"
                            params={{ slug: op.slug }}
                            className="text-ink no-underline hover:text-brand-600"
                          >
                            {op.name}
                          </Link>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs font-semibold text-brand-700">
                          {op.pricingMin != null && op.pricingMax != null
                            ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
                            : 'Request quote'}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-charcoal-700">
                          {op.sizes.length > 0 ? `${op.sizes.join(', ')} yd` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-charcoal-700">
                          {op.drivewaySuitable ? 'Yes' : 'Ask'}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-charcoal-700">
                          {op.sameDayCapable ? 'Yes' : 'Next-day+'}
                        </td>
                        {primaryPartner && (
                          <td className="px-3 py-2.5 text-right">
                            <a
                              href={buildPartnerGoPath(primaryPartner.id, {
                                src: 'city_table',
                                city: city.name,
                                state: city.state,
                                citySlug: city.slug,
                                stateSlug: city.stateSlug,
                                slug: op.slug,
                                from: pathname,
                              })}
                              target="_blank"
                              rel="sponsored noopener"
                              onClick={() =>
                                trackAffiliateClick(primaryPartner.id, {
                                  src: 'city_table',
                                  cat: primaryPartner.id === 'angi' ? 'waste' : undefined,
                                  city: city.name,
                                  state: city.state,
                                  slug: op.slug,
                                })
                              }
                              className="font-mono text-xs font-bold uppercase tracking-wider text-brand-600 no-underline hover:underline"
                            >
                              Quote →
                            </a>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {availableSizes.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
                    Size specs:
                  </span>
                  {availableSizes.map((yards) => {
                    const slug = sizeSlugForYards(yards);
                    if (!slug) {
                      return (
                        <span
                          key={yards}
                          className="chip bg-charcoal-900 text-brand-400"
                        >
                          {yards} yd
                        </span>
                      );
                    }
                    return (
                      <Link
                        key={yards}
                        to="/sizes/$slug"
                        params={{ slug }}
                        className="chip bg-charcoal-900 text-brand-400 no-underline hover:bg-brand-500 hover:text-white"
                      >
                        {yards} yd →
                      </Link>
                    );
                  })}
                </div>
              )}

              {availableMaterials.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
                    Accepted debris:
                  </span>
                  {availableMaterials.map((id) => {
                    const label = MATERIALS.find((m) => m.id === id)?.label ?? id;
                    return (
                      <span
                        key={id}
                        className="chip border border-charcoal-200 bg-surface text-charcoal-700"
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <section>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow text-brand-600">The lineup</p>
                <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
                  Top operators in {city.name}
                </h2>
              </div>
              <Link
                to="/search"
                search={{ q: `${city.name}, ${city.state}` }}
                className="font-mono text-xs font-semibold uppercase tracking-widest"
              >
                Full search with filters →
              </Link>
            </div>
            <div className="mt-6 space-y-4">
              {ops.length === 0 ? (
                <div className="space-y-4">
                  <PartnerQuoteBox
                    id=""
                    context="city"
                    variant="empty-area"
                    city={city.name}
                    state={city.state}
                    citySlug={city.slug}
                    stateSlug={city.stateSlug}
                  />
                  <div className="card border-2 border-dashed border-charcoal-300 p-6 text-center">
                    <p className="text-sm text-muted">
                      Planning your project? Check container sizes, local cost factors, or nearby
                      metros.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-3">
                      <Link
                        to="/guides/$slug"
                        params={{ slug: 'dumpster-size-guide' }}
                        className="btn-secondary text-sm"
                      >
                        Size guide
                      </Link>
                      <Link
                        to="/guides/$slug"
                        params={{ slug: 'how-much-do-dumpster-rentals-cost' }}
                        className="btn-secondary text-sm"
                      >
                        Cost guide
                      </Link>
                      <Link to="/search" className="btn-secondary text-sm">
                        Search operators
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                ops.map((op) => <OperatorCard key={op.id} operator={op} headingLevel="h3" />)
              )}
            </div>
          </section>

          <JunkRemovalCallout context="city" city={city.name} state={city.state} />

          <ProjectProsBox
            context="city"
            categories={getDefaultProjectCategories(4)}
            city={city.name}
            state={city.state}
            citySlug={city.slug}
            stateSlug={city.stateSlug}
          />

          <DiyHaulingGearBox
            context="city"
            city={city.name}
            state={city.state}
            citySlug={city.slug}
            stateSlug={city.stateSlug}
            heading={`Hauling & loading gear for your ${city.name} project`}
          />

          <section className="card p-6">
            <p className="eyebrow text-brand-600">FAQ</p>
            <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
              {city.name} dumpster rental FAQ
            </h2>
            <dl className="mt-5 space-y-5">
              {faqs.map((f) => (
                <div key={f.question}>
                  <dt className="font-semibold text-ink">{f.question}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-charcoal-700">{f.answer}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="card p-6">
            <p className="eyebrow text-brand-600">Nearby</p>
            <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
              Dumpster rental near {city.name}
            </h2>
            {nearby.length > 0 && (
              <ul className="mt-4 grid gap-2.5 text-sm font-medium sm:grid-cols-2">
                {nearby.map((n) => (
                  <li key={`${n.stateSlug}/${n.slug}`}>
                    <Link
                      to="/dumpster-rental/$state/$city"
                      params={{ state: n.stateSlug, city: n.slug }}
                    >
                      {n.name}, {n.state}
                    </Link>
                    <span className="font-mono text-xs text-muted"> · {n.miles} mi</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-sm font-medium">
              <Link to="/dumpster-rental/$state" params={{ state: city.stateSlug }}>
                All {stateName(city.state)} dumpster rental cities →
              </Link>
            </p>
          </section>

          <section className="card p-6">
            <p className="eyebrow text-brand-600">Read next</p>
            <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
              Related services &amp; guides
            </h2>
            <ul className="mt-4 grid gap-2.5 text-sm font-medium sm:grid-cols-2">
              <li>
                <Link to="/sizes">Compare dumpster sizes (2–40 yard)</Link>
              </li>
              <li>
                <Link to="/services">Browse dumpster rentals by project</Link>
              </li>
              {sameDayCount > 0 && (
                <li>
                  <Link to="/services/$slug" params={{ slug: 'same-day-dumpster-rental' }}>
                    Same-day dumpster rental options
                  </Link>
                </li>
              )}
              {availableMaterials.includes('concrete') && (
                <li>
                  <Link to="/services/$slug" params={{ slug: 'concrete-dumpster-rental' }}>
                    Concrete &amp; dirt dumpster rentals
                  </Link>
                </li>
              )}
              {availableMaterials.includes('roofing') && (
                <li>
                  <Link to="/services/$slug" params={{ slug: 'roofing-dumpster-rental' }}>
                    Roofing &amp; shingle dumpster rentals
                  </Link>
                </li>
              )}
              {availableMaterials.includes('yard') && (
                <li>
                  <Link to="/services/$slug" params={{ slug: 'yard-waste-dumpster-rental' }}>
                    Yard waste &amp; brush dumpster rentals
                  </Link>
                </li>
              )}
              <li>
                <Link to="/guides/$slug" params={{ slug: 'how-much-do-dumpster-rentals-cost' }}>
                  2026 dumpster rental prices
                </Link>
              </li>
              <li>
                <Link to="/guides/$slug" params={{ slug: 'dumpster-rental-vs-junk-removal' }}>
                  Dumpster rental vs. junk removal
                </Link>
              </li>
              <li>
                <Link to="/guides/$slug" params={{ slug: 'bagster-vs-dumpster-rental' }}>
                  Bagster vs. 10-yard dumpster
                </Link>
              </li>
              <li>
                <Link to="/guides/$slug" params={{ slug: 'what-can-go-in-a-dumpster' }}>
                  What can go in a dumpster
                </Link>
              </li>
              <li>
                <Link to="/guides/$slug" params={{ slug: 'dumpster-permits-overview' }}>
                  Street permit rules
                </Link>
              </li>
              <li>
                <Link to="/guides/$slug" params={{ slug: 'dumpster-rental-cost-factors' }}>
                  Cost factors &amp; hidden fees
                </Link>
              </li>
            </ul>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <MapView
            markers={markers}
            centerLat={city.lat}
            centerLng={city.lng}
            zoom={10}
            heightClass="h-80"
          />
          <InlineQuoteStrip
            context="city_sidebar"
            heading={`Fast quotes in ${city.name}`}
            subtext="Compare free local roll-off pricing & availability by ZIP."
            ctaLabel="Get Free Quotes"
            city={city.name}
            state={city.state}
            citySlug={city.slug}
            stateSlug={city.stateSlug}
          />
          <div className="card p-4 text-sm text-muted">
            Map pins use operator HQ coordinates for illustration. Confirm delivery service area
            when comparing quotes.
          </div>
        </aside>
      </div>

      <MobileMonetizationBar
        context="city"
        city={city.name}
        state={city.state}
        citySlug={city.slug}
        stateSlug={city.stateSlug}
      />
    </>
  );
}
