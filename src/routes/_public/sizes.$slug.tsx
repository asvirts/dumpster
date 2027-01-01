import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import {
  HeroQuoteCta,
  JunkRemovalCallout,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { AmazonCleanoutGearBox } from '../../components/AmazonCleanoutGearBox';
import { DiyHaulingGearBox } from '../../components/DiyHaulingGearBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { SearchForm } from '../../components/SearchForm';
import { getProjectCategoriesForSize } from '../../lib/angi-links';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  pageSeoHead,
} from '../../lib/seo';
import {
  getCommercialSizeSpecs,
  getRollOffSizeSpecs,
  getSizeSpecBySlug,
} from '../../lib/sizes';
import { safeJsonLdStringify } from '../../lib/urls';
import { getSizePageData } from '../../server/public';
import { Route as RootRoute } from '../__root';

export const Route = createFileRoute('/_public/sizes/$slug')({
  loader: async ({ params }) => {
    const data = await getSizePageData({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { spec } = loaderData;
    return pageSeoHead({
      path: `/sizes/${spec.slug}`,
      title: spec.seoTitle,
      description: spec.seoDescription,
    });
  },
  component: SizeDetailPage,
});

function SizeDetailPage() {
  const { spec, exactOperatorCount, nearbyOperatorCount, cities } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();

  const isCommercial = spec.containerType === 'front-load';
  const siblingSizes = isCommercial ? getCommercialSizeSpecs() : getRollOffSizeSpecs();
  const sizeDown = spec.sizeDownSlug ? getSizeSpecBySlug(spec.sizeDownSlug) : null;
  const sizeUp = spec.sizeUpSlug ? getSizeSpecBySlug(spec.sizeUpSlug) : null;
  const url = `${siteUrl}/sizes/${spec.slug}`;
  const showJunkCallout = spec.yards <= 12;

  const jsonLdItems = [
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Dumpster Sizes', url: `${siteUrl}/sizes` },
      { name: spec.label, url },
    ]),
    faqJsonLd(spec.faqs),
  ];

  const operatorCoverageText = isCommercial
    ? 'Compare commercial waste & temporary roll-off quotes by city or ZIP'
    : exactOperatorCount > 0
      ? `${exactOperatorCount} local hauler${exactOperatorCount === 1 ? '' : 's'} nationwide list ${spec.yards}-yard containers`
      : nearbyOperatorCount > 0
        ? `${nearbyOperatorCount} local haulers nationwide offer ${spec.yards}-yard or nearby ${spec.nearbyYards?.join('/')} yd containers`
        : 'Compare local haulers by city or ZIP';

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
            <Link to="/sizes" className="text-charcoal-400 no-underline hover:text-brand-400">
              Sizes
            </Link>
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">{spec.label}</span>
          </nav>

          <p className="eyebrow mt-6 text-brand-400">
            {isCommercial
              ? `${spec.yards}-yard commercial front-load guide`
              : `${spec.yards}-yard roll-off dimensions & pricing`}
          </p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            <span className="text-brand-500">{spec.yards} Yard</span> Dumpster Rental
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-charcoal-200">
            {spec.directAnswer}
          </p>

          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm />
          </div>
          <HeroQuoteCta
            context="size"
            label={`Compare Partner ${spec.yards}-Yard Quotes`}
            size={String(spec.yards)}
            slug={spec.slug}
          />
          <p className="mt-4 font-mono text-xs uppercase tracking-widest text-charcoal-400">
            {operatorCoverageText} · direct hauler contacts
          </p>
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        {/* Dimensions & Spec strip */}
        <section>
          <p className="eyebrow text-brand-600">Dimensions &amp; capacity</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            How big is a {spec.yards}-yard dumpster?
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                {spec.yards}-yard dimensions
              </p>
              <p className="mt-2 font-mono text-lg font-bold text-ink">{spec.dimensions}</p>
            </div>
            <div className="card p-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                {spec.pricingLabel}
              </p>
              <p className="mt-2 font-mono text-lg font-bold text-brand-600">
                {spec.typicalPriceRange}
              </p>
            </div>
            <div className="card p-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                Capacity
              </p>
              <p className="mt-2 font-semibold text-ink">{spec.pickupLoads}</p>
              <p className="mt-0.5 font-mono text-xs text-muted">{spec.trashBags}</p>
            </div>
            <div className="card p-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                Weight limit
              </p>
              <p className="mt-2 font-mono text-lg font-bold text-ink">{spec.weightAllowance}</p>
            </div>
          </div>
        </section>

        <PartnerQuoteBox context="size" size={String(spec.yards)} slug={spec.slug} />

        {/* Best for + Watch out for */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <p className="eyebrow text-brand-600">Best fit</p>
            <h2 className="mt-2 font-display text-2xl uppercase tracking-tight text-ink">
              What a {spec.yards}-yard dumpster fits
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-charcoal-700 marker:text-brand-500">
              {spec.bestFor.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-4 border-t border-border pt-4 text-sm text-charcoal-700">
              <strong className="text-ink">
                {isCommercial ? 'Site & enclosure fit:' : 'Driveway fit:'}
              </strong>{' '}
              {spec.drivewayFit}
            </p>
          </div>

          <div className="border-2 border-charcoal-900 bg-hazard shadow-[4px_4px_0_0_#121417]">
            <div className="hazard-bar" aria-hidden="true" />
            <div className="p-6">
              <p className="eyebrow text-charcoal-900">Before you book</p>
              <h2 className="mt-2 font-display text-2xl uppercase tracking-tight text-charcoal-900">
                Weight &amp; sizing traps to avoid
              </h2>
              <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm font-medium leading-relaxed text-charcoal-900">
                {spec.watchOutFor.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                {sizeDown && (
                  <Link
                    to="/sizes/$slug"
                    params={{ slug: sizeDown.slug }}
                    className="btn-secondary text-xs"
                  >
                    ← Compare {sizeDown.yards} yard
                  </Link>
                )}
                {sizeUp && (
                  <Link
                    to="/sizes/$slug"
                    params={{ slug: sizeUp.slug }}
                    className="btn-secondary text-xs"
                  >
                    Compare {sizeUp.yards} yard →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {showJunkCallout && (
          <JunkRemovalCallout context="size" size={String(spec.yards)} slug={spec.slug} />
        )}

        <ProjectProsBox
          context="size"
          categories={getProjectCategoriesForSize(spec.slug)}
          size={String(spec.yards)}
          slug={spec.slug}
          heading={`Common ${spec.yards}-yard projects: compare local pros`}
        />

        <DiyHaulingGearBox
          context="size"
          size={String(spec.yards)}
          slug={spec.slug}
        />

        {/* Full size comparison table */}
        <section>
          <p className="eyebrow text-brand-600">Compare sizes</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            How a {spec.yards}-yard compares to other{' '}
            {isCommercial ? 'commercial bins' : 'roll-offs'}
          </h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-2 border-charcoal-900 text-left text-sm">
              <thead>
                <tr className="border-b-2 border-charcoal-900 bg-charcoal-900 font-mono text-xs uppercase tracking-wider text-white">
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Dimensions</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">{spec.pricingLabel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {siblingSizes.map((s) => {
                  const isCurrent = s.slug === spec.slug;
                  return (
                    <tr key={s.slug} className={isCurrent ? 'bg-brand-50 font-semibold' : ''}>
                      <td className="px-4 py-3">
                        {isCurrent ? (
                          <span className="font-bold text-brand-700">
                            {s.yards} yard (this size)
                          </span>
                        ) : (
                          <Link
                            to="/sizes/$slug"
                            params={{ slug: s.slug }}
                            className="font-semibold text-ink no-underline hover:text-brand-600"
                          >
                            {s.yards} yard →
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-charcoal-700">
                        {s.dimensions}
                      </td>
                      <td className="px-4 py-3 text-charcoal-700">
                        {isCommercial ? s.trashBags : s.pickupLoads}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-brand-700">
                        {s.typicalPriceRange}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">
            <Link to="/sizes" className="font-semibold text-brand-600">
              Compare all 2–40 yard commercial &amp; roll-off dumpster sizes →
            </Link>
          </p>
        </section>

        <AmazonCleanoutGearBox
          context="size"
          size={String(spec.yards)}
          slug={spec.slug}
          heading={`Cleanout supplies for a ${spec.yards}-yard dumpster`}
        />

        {/* Rent by city */}
        {cities.length > 0 && (
          <section>
            <p className="eyebrow text-brand-600">Local availability</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Rent a {spec.yards}-yard dumpster by city
            </h2>
            <p className="mt-2 text-sm text-muted">
              Choose your metro to compare local haulers, direct phone numbers &amp;
              websites, and city-specific permit rules.
            </p>
            <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {cities.map((c) => (
                <li key={c.id}>
                  <Link
                    to="/dumpster-rental/$state/$city"
                    params={{ state: c.stateSlug, city: c.slug }}
                    className="block border-2 border-charcoal-200 bg-white px-3 py-2 text-sm font-semibold text-ink no-underline transition hover:border-charcoal-900 hover:bg-brand-50 hover:text-brand-700"
                  >
                    {c.name}, {c.state}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* FAQ */}
        <section className="card p-6">
          <p className="eyebrow text-brand-600">FAQ</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            {spec.label} dimensions &amp; pricing FAQ
          </h2>
          <dl className="mt-5 space-y-5">
            {spec.faqs.map((f) => (
              <div key={f.question}>
                <dt className="font-semibold text-ink">{f.question}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-charcoal-700">{f.answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Related guides */}
        <section className="card p-6">
          <p className="eyebrow text-brand-600">Read next</p>
          <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
            Calculators &amp; planning guides
          </h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            <li>
              <Link to="/calculators/cubic-yard-calculator">Cubic yard calculator</Link>
            </li>
            <li>
              <Link to="/calculators/dumpster-weight-calculator">
                Dumpster &amp; shingle weight calculator
              </Link>
            </li>
            <li>
              <Link to="/sizes" hash="size-calculator">
                Interactive dumpster size estimator
              </Link>
            </li>
            {spec.yards <= 10 && (
              <li>
                <Link to="/services/$slug" params={{ slug: 'small-dumpster-rental' }}>
                  Small &amp; mini dumpster rentals (2–10 yd)
                </Link>
              </li>
            )}
            <li>
              <Link to="/guides/$slug" params={{ slug: 'how-much-do-dumpster-rentals-cost' }}>
                2027 dumpster rental prices
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'dumpster-size-guide' }}>
                Complete dumpster size guide
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'residential-vs-commercial' }}>
                Residential vs. commercial rentals
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'what-can-go-in-a-dumpster' }}>
                Accepted &amp; prohibited materials
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'dumpster-permits-overview' }}>
                Street permit rules
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <MobileMonetizationBar context="size" size={String(spec.yards)} slug={spec.slug} />
    </>
  );
}
