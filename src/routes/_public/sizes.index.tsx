import { createFileRoute, Link } from '@tanstack/react-router';
import { AmazonCleanoutGearBox } from '../../components/AmazonCleanoutGearBox';
import { DiyHaulingGearBox } from '../../components/DiyHaulingGearBox';
import { DumpsterSizeEstimator } from '../../components/DumpsterSizeEstimator';
import {
  HeroQuoteCta,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { SearchForm } from '../../components/SearchForm';
import { getDefaultProjectCategories } from '../../lib/angi-links';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  itemListJsonLd,
  pageSeoHead,
} from '../../lib/seo';
import {
  getAllSizeSpecs,
  getCommercialSizeSpecs,
  getRollOffSizeSpecs,
} from '../../lib/sizes';
import { safeJsonLdStringify } from '../../lib/urls';
import { Route as RootRoute } from '../__root';

const TITLE = 'Dumpster Rental Sizes (2–40 Yard): Dimensions & Prices';
const DESCRIPTION =
  'Compare 10–40 yd roll-off and 2–8 yd commercial front-load dumpster dimensions, capacities, weight limits & 2027 prices, plus an interactive size calculator.';

const HUB_FAQS = [
  {
    question: 'What is the most common residential dumpster size?',
    answer:
      'A 20-yard roll-off dumpster (roughly 22×8×4.5 ft, ~6 pickup loads) is the most popular residential size. It handles single-layer roof tear-offs, whole-home cleanouts, and multi-room remodels while offering the lowest cost per cubic yard for homeowners.',
  },
  {
    question: 'Should I rent a 10-yard, 12-yard, or 15-yard dumpster for a small project?',
    answer:
      'Choose a 10-yard box for single-car garage cleanouts, small bathroom remodels, or heavy concrete/dirt loads. Step up to a 12- or 15-yard container if you are clearing bulky furniture, tearing out flooring, or remodeling a kitchen. The extra space typically adds $25–$75.',
  },
  {
    question: 'What is the difference between 2–8 yard commercial dumpsters and 10–40 yard roll-offs?',
    answer:
      '2-, 4-, 6-, and 8-yard dumpsters are lidded front-load bins serviced on recurring monthly schedules for restaurants, offices, retail plazas, and apartments. 10- to 40-yard dumpsters are open-top temporary roll-off containers rented for 7–14 days for cleanouts, remodels, roofing, and construction.',
  },
  {
    question: 'How do I avoid overpaying for the wrong dumpster size?',
    answer:
      'Match both volume and material density. Renting one size up almost always costs less than paying for a second haul, except with heavy debris like concrete, brick, or dirt where smaller 10-yard boxes prevent highway weight overages.',
  },
];

export const Route = createFileRoute('/_public/sizes/')({
  loader: () => ({
    rollOffSizes: getRollOffSizeSpecs(),
    commercialSizes: getCommercialSizeSpecs(),
    allSizes: getAllSizeSpecs(),
  }),
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: () =>
    pageSeoHead({
      path: '/sizes',
      title: TITLE,
      description: DESCRIPTION,
    }),
  component: SizesIndexPage,
});

function SizesIndexPage() {
  const { rollOffSizes, commercialSizes, allSizes } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();

  const jsonLdItems = [
    itemListJsonLd(
      allSizes.map((s) => ({
        name: `${s.label} (${s.dimensions})`,
        url: `${siteUrl}/sizes/${s.slug}`,
      })),
      'Roll-off and commercial dumpster sizes',
    ),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Dumpster Sizes', url: `${siteUrl}/sizes` },
    ]),
    faqJsonLd(HUB_FAQS),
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
            <span className="text-brand-400">Sizes</span>
          </nav>
          <p className="eyebrow mt-6 text-brand-400">Container dimensions &amp; specs</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Dumpster rental <span className="text-brand-500">sizes</span> (2–40 yard)
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Use our interactive size calculator or compare exact dimensions, pickup-truck
            equivalents, included weight limits, and typical 2027 prices across temporary 10–40 yard
            roll-offs and recurring 2–8 yard commercial front-load bins.
          </p>
          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a href="#size-calculator" className="btn-primary">
              Launch Size Calculator ↓
            </a>
            <HeroQuoteCta
              context="size_hub"
              label="Compare Partner Quotes"
              className="flex flex-wrap items-center gap-3"
            />
          </div>
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        <DumpsterSizeEstimator id="size-calculator" />

        <section className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/calculators/cubic-yard-calculator"
            className="card flex flex-col justify-between p-5 text-ink no-underline"
          >
            <div>
              <p className="eyebrow text-brand-600">Volume tool</p>
              <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
                Cubic yard calculator (L × W × H)
              </h2>
              <p className="mt-1.5 text-sm text-charcoal-700">
                Have exact pile or slab dimensions? Convert feet or inches to cubic feet, cubic
                yards, and pickup truck loads.
              </p>
            </div>
            <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
              Open cubic yard calculator →
            </p>
          </Link>
          <Link
            to="/calculators/dumpster-weight-calculator"
            className="card flex flex-col justify-between p-5 text-ink no-underline"
          >
            <div>
              <p className="eyebrow text-brand-600">Tonnage &amp; shingle tool</p>
              <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
                Dumpster &amp; shingle weight calculator
              </h2>
              <p className="mt-1.5 text-sm text-charcoal-700">
                Estimate tons for roofing squares, concrete slabs, drywall, lumber &amp; junk to
                stay under 1–6 ton limits.
              </p>
            </div>
            <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
              Open weight calculator →
            </p>
          </Link>
        </section>

        {/* Roll-off table */}
        <section>
          <p className="eyebrow text-brand-600">Temporary rentals · 7–14 days</p>
          <h2
            id="roll-off-table-heading"
            className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl"
          >
            Roll-off dumpster dimensions &amp; prices (10–40 yard)
          </h2>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="roll-off-table-heading"
            className="mt-5 overflow-x-auto"
          >
            <table className="w-full border-2 border-charcoal-900 text-left text-sm shadow-[4px_4px_0_0_#121417]">
              <caption className="sr-only">
                Roll-off dumpster sizes from 10 to 40 yards with typical dimensions, pickup truck
                load capacity, weight allowances, and 2027 7-day price ranges.
              </caption>
              <thead>
                <tr className="border-b-2 border-charcoal-900 bg-charcoal-900 font-mono text-xs uppercase tracking-wider text-white">
                  <th scope="col" className="px-4 py-3">
                    Size
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Typical dimensions
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Capacity
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Weight included
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Typical 7-day price
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {rollOffSizes.map((s) => (
                  <tr key={s.slug}>
                    <th scope="row" className="px-4 py-3 font-bold text-ink">
                      <Link
                        to="/sizes/$slug"
                        params={{ slug: s.slug }}
                        className="text-ink no-underline hover:text-brand-600"
                      >
                        {s.yards} yard →
                      </Link>
                    </th>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-700">
                      {s.dimensions}
                    </td>
                    <td className="px-4 py-3 text-charcoal-700">{s.pickupLoads}</td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-700">
                      {s.weightAllowance}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-brand-700">
                      {s.typicalPriceRange}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Roll-off cards */}
        <section>
          <p className="eyebrow text-brand-600">Detailed roll-off specs</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
            Explore residential &amp; construction roll-off sizes
          </h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rollOffSizes.map((s) => (
              <li key={s.slug}>
                <article className="card group relative flex h-full flex-col p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-4xl text-brand-500">
                      {s.yards}
                      <span className="ml-1 font-mono text-sm font-semibold uppercase text-muted">
                        yd
                      </span>
                    </p>
                    <p className="font-mono text-sm font-bold text-ink">{s.typicalPriceRange}</p>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-ink">
                    <Link
                      to="/sizes/$slug"
                      params={{ slug: s.slug }}
                      className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                    >
                      {s.label} rental
                    </Link>
                  </h3>
                  <p className="mt-1 font-mono text-xs text-muted">{s.dimensions}</p>
                  <p className="mt-3 text-sm leading-relaxed text-charcoal-700">{s.tagline}</p>
                  <span
                    aria-hidden="true"
                    className="mt-auto pt-4 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600 group-hover:text-brand-700"
                  >
                    Dimensions, pricing &amp; FAQ →
                  </span>
                </article>
              </li>
            ))}
          </ul>
        </section>

        <AmazonCleanoutGearBox context="size_hub" />

        {/* Commercial front-load section */}
        <section id="commercial-sizes">
          <p className="eyebrow text-brand-600">Recurring business waste · monthly service</p>
          <h2
            id="commercial-table-heading"
            className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl"
          >
            Commercial front-load dumpster sizes (2–8 yard)
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            Lidded 2-, 4-, 6-, and 8-yard front-load containers serve restaurants, offices, retail
            plazas, and apartment buildings on weekly collection routes.
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="commercial-table-heading"
            className="mt-5 overflow-x-auto"
          >
            <table className="w-full border-2 border-charcoal-900 text-left text-sm shadow-[4px_4px_0_0_#121417]">
              <caption className="sr-only">
                Commercial front-load dumpster sizes from 2 to 8 yards with dimensions, trash bag
                capacity, lift weight limits, and typical monthly cost.
              </caption>
              <thead>
                <tr className="border-b-2 border-charcoal-900 bg-charcoal-900 font-mono text-xs uppercase tracking-wider text-white">
                  <th scope="col" className="px-4 py-3">
                    Size
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Typical dimensions
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Bag capacity
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Lift weight limit
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Typical monthly cost
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {commercialSizes.map((s) => (
                  <tr key={s.slug}>
                    <th scope="row" className="px-4 py-3 font-bold text-ink">
                      <Link
                        to="/sizes/$slug"
                        params={{ slug: s.slug }}
                        className="text-ink no-underline hover:text-brand-600"
                      >
                        {s.yards} yard →
                      </Link>
                    </th>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-700">
                      {s.dimensions}
                    </td>
                    <td className="px-4 py-3 text-charcoal-700">{s.trashBags}</td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-700">
                      {s.weightAllowance}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-brand-700">
                      {s.typicalPriceRange}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {commercialSizes.map((s) => (
              <li key={s.slug}>
                <article className="card group relative flex h-full flex-col p-5 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-3xl text-brand-500">
                      {s.yards}
                      <span className="ml-1 font-mono text-xs font-semibold uppercase text-muted">
                        yd
                      </span>
                    </p>
                    <p className="font-mono text-xs font-bold text-ink">{s.typicalPriceRange}</p>
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-ink">
                    <Link
                      to="/sizes/$slug"
                      params={{ slug: s.slug }}
                      className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                    >
                      {s.label}
                    </Link>
                  </h3>
                  <p className="mt-1 font-mono text-xs text-muted">{s.dimensions}</p>
                  <p className="mt-2.5 text-xs leading-relaxed text-charcoal-700">{s.tagline}</p>
                  <span
                    aria-hidden="true"
                    className="mt-auto pt-3 font-mono text-[11px] font-semibold uppercase tracking-widest text-brand-600 group-hover:text-brand-700"
                  >
                    Dimensions &amp; pricing →
                  </span>
                </article>
              </li>
            ))}
          </ul>
        </section>

        <PartnerQuoteBox context="size" />

        <ProjectProsBox
          context="size_hub"
          categories={getDefaultProjectCategories(4)}
          heading="Planning a remodel, roof, or cleanout? Compare pros"
        />

        <DiyHaulingGearBox context="size_hub" />

        <section className="card p-6">
          <p className="eyebrow text-brand-600">FAQ</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Dumpster sizing questions, answered
          </h2>
          <dl className="mt-5 space-y-5">
            {HUB_FAQS.map((f) => (
              <div key={f.question}>
                <dt className="font-semibold text-ink">{f.question}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-charcoal-700">{f.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <MobileMonetizationBar context="size_hub" />
    </>
  );
}
