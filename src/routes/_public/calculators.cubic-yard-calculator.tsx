import { createFileRoute, Link } from '@tanstack/react-router';
import { CubicYardCalculator } from '../../components/CubicYardCalculator';
import {
  HeroQuoteCta,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { SearchForm } from '../../components/SearchForm';
import { CUBIC_FEET_REFERENCE_TABLE } from '../../lib/cubic-yard-calculator';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  pageSeoHead,
  webApplicationJsonLd,
} from '../../lib/seo';
import { getRollOffSizeSpecs } from '../../lib/sizes';
import { safeJsonLdStringify } from '../../lib/urls';
import { Route as RootRoute } from '../__root';

const TITLE = 'Cubic Yard Calculator: Cu Ft to Yards & Dumpster Size';
const DESCRIPTION =
  'Free cubic yard calculator (L × W × H in feet or inches). Convert cubic feet to cubic yards (27 cu ft = 1 cu yd), pickup loads & matching dumpster size.';

const FAQS = [
  {
    question: 'How many cubic feet are in a cubic yard?',
    answer:
      'There are exactly 27 cubic feet in 1 cubic yard. Because 1 yard equals 3 feet, a cube measuring 3 feet long × 3 feet wide × 3 feet high contains 3 × 3 × 3 = 27 cubic feet (46,656 cubic inches). To convert any volume in cubic feet to cubic yards, divide by 27.',
  },
  {
    question: 'How do you calculate cubic yards from feet or inches?',
    answer:
      'If all measurements are in feet, multiply Length × Width × Height and divide by 27. If all measurements are in inches, multiply Length × Width × Height and divide by 46,656. For concrete slabs, mulch, or topsoil measured in feet with depth in inches, use (Length ft × Width ft × Depth in) ÷ 324.',
  },
  {
    question: 'How many cubic yards fit in a pickup truck bed?',
    answer:
      'A standard full-size pickup truck with an 8-foot bed holds roughly 2.5 to 3.3 cubic yards when loaded slightly above the bed rails, while a short 5.5- to 6.5-foot bed holds closer to 2 cubic yards. A 10-yard dumpster holds roughly 3 pickup loads, and a 20-yard dumpster holds about 6 pickup loads.',
  },
  {
    question: 'How many cubic feet are in a 10-, 20-, or 30-yard dumpster?',
    answer:
      'Multiply the dumpster yardage by 27: a 10-yard dumpster holds 270 cubic feet, a 15-yard holds 405 cubic feet, a 20-yard holds 540 cubic feet, a 30-yard holds 810 cubic feet, and a 40-yard dumpster holds 1,080 cubic feet.',
  },
  {
    question: 'Should I round up when picking a roll-off dumpster size?',
    answer:
      'Yes for bulky household, lumber, and remodeling waste—broken debris creates air gaps, so stepping up one container size (typically $30–$75 more) is far cheaper than paying for a second haul. For dense concrete, brick, or dirt, do NOT upsize past a 10-yard heavy-debris container because truck weight limits cap the load first.',
  },
];

export const Route = createFileRoute('/_public/calculators/cubic-yard-calculator')({
  loader: () => ({
    rollOffSizes: getRollOffSizeSpecs(),
  }),
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: () =>
    pageSeoHead({
      path: '/calculators/cubic-yard-calculator',
      title: TITLE,
      description: DESCRIPTION,
    }),
  component: CubicYardCalculatorPage,
});

function CubicYardCalculatorPage() {
  const { rollOffSizes } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();
  const pageUrl = `${siteUrl}/calculators/cubic-yard-calculator`;

  const jsonLdItems = [
    webApplicationJsonLd({
      name: 'Cubic Yard Calculator & Dumpster Size Matcher',
      description: DESCRIPTION,
      url: pageUrl,
      siteUrl,
    }),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Calculators', url: `${siteUrl}/calculators` },
      { name: 'Cubic Yard Calculator', url: pageUrl },
    ]),
    faqJsonLd(FAQS),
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
            <Link to="/calculators" className="text-charcoal-400 no-underline hover:text-brand-400">
              Calculators
            </Link>
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">Cubic Yard Calculator</span>
          </nav>

          <p className="eyebrow mt-6 text-brand-400">Volume conversion &amp; container sizing</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            <span className="text-brand-500">Cubic Yard</span> Calculator
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-charcoal-200">
            Convert Length × Width × Height in feet or inches into{' '}
            <strong className="text-white">cubic yards</strong>,{' '}
            <strong className="text-white">cubic feet</strong> (1 cubic yard = 27 cubic feet),
            pickup truck loads, and the exact roll-off dumpster size you need.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a href="#cubic-yard-calculator" className="btn-primary">
              Calculate Cubic Yards ↓
            </a>
            <Link to="/calculators/dumpster-weight-calculator" className="btn-outline-light">
              Need Debris Weight in Tons? →
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        <CubicYardCalculator id="cubic-yard-calculator" />

        {/* Answer-first box for "how many cubic feet in a cubic yard" */}
        <section className="card p-6 sm:p-8">
          <p className="eyebrow text-brand-600">Quick conversion formula</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
            How many cubic feet are in a cubic yard?
          </h2>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-charcoal-700">
            There are exactly <strong className="text-ink">27 cubic feet in 1 cubic yard</strong>.
            Since 1 yard equals 3 feet, a 1-yard cube measures{' '}
            <strong className="text-ink">3 ft × 3 ft × 3 ft = 27 cu ft</strong> (or{' '}
            <strong className="text-ink">46,656 cubic inches</strong>). To convert any space from
            cubic feet to cubic yards, divide total cubic feet by <strong className="text-ink">27</strong>.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="border-2 border-charcoal-900 bg-surface p-4">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-brand-600">
                All measurements in feet
              </p>
              <p className="mt-2 font-mono text-sm font-bold text-ink">
                Cu Yd = (L × W × H) ÷ 27
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Example: 12 ft × 8 ft × 4 ft = 384 cu ft ÷ 27 = <strong>14.22 cu yd</strong>.
              </p>
            </div>
            <div className="border-2 border-charcoal-900 bg-surface p-4">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-brand-600">
                Area (ft) × depth (inches)
              </p>
              <p className="mt-2 font-mono text-sm font-bold text-ink">
                Cu Yd = (L × W × Depth) ÷ 324
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Example: 20 ft × 20 ft × 4 in concrete slab = 1,600 ÷ 324 = <strong>4.94 cu yd</strong>.
              </p>
            </div>
            <div className="border-2 border-charcoal-900 bg-surface p-4">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-brand-600">
                All measurements in inches
              </p>
              <p className="mt-2 font-mono text-sm font-bold text-ink">
                Cu Yd = (L × W × H) ÷ 46,656
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Example: 72 in × 36 in × 36 in = 93,312 cu in ÷ 46,656 = <strong>2.00 cu yd</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* Cubic Feet to Cubic Yards & Dumpster Reference Table */}
        <section>
          <p className="eyebrow text-brand-600">Conversion chart</p>
          <h2
            id="cuft-table-heading"
            className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl"
          >
            Cubic feet to cubic yards &amp; dumpster size chart
          </h2>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="cuft-table-heading"
            className="mt-5 overflow-x-auto"
          >
            <table className="w-full border-2 border-charcoal-900 text-left text-sm shadow-[4px_4px_0_0_#121417]">
              <caption className="sr-only">
                Conversion table from cubic feet to cubic yards, pickup truck loads, and recommended
                roll-off dumpster sizes.
              </caption>
              <thead>
                <tr className="border-b-2 border-charcoal-900 bg-charcoal-900 font-mono text-xs uppercase tracking-wider text-white">
                  <th scope="col" className="px-4 py-3">
                    Cubic feet (cu ft)
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Cubic yards (cu yd)
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Pickup truck loads
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Matching dumpster
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {CUBIC_FEET_REFERENCE_TABLE.map((row) => (
                  <tr key={row.cubicFeet}>
                    <th scope="row" className="px-4 py-3 font-mono font-bold text-ink">
                      {row.cubicFeet.toLocaleString()} cu ft
                    </th>
                    <td className="px-4 py-3 font-mono font-bold text-brand-700">
                      {row.cubicYards} cu yd
                    </td>
                    <td className="px-4 py-3 text-charcoal-700">{row.pickupLoads}</td>
                    <td className="px-4 py-3">
                      <Link
                        to="/sizes/$slug"
                        params={{ slug: row.dumpsterSlug }}
                        className="font-semibold text-brand-600 no-underline hover:underline"
                      >
                        {row.dumpsterLabel} →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Roll-off dimensions strip */}
        <section>
          <p className="eyebrow text-brand-600">Standard roll-off boxes</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Compare roll-off dumpster dimensions &amp; 2027 prices
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rollOffSizes.map((s) => (
              <li key={s.slug}>
                <Link
                  to="/sizes/$slug"
                  params={{ slug: s.slug }}
                  className="card block h-full p-5 text-ink no-underline"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-3xl text-brand-500">
                      {s.yards}
                      <span className="ml-1 font-mono text-xs font-semibold uppercase text-muted">
                        yd ({s.yards * 27} cu ft)
                      </span>
                    </p>
                    <p className="font-mono text-xs font-bold text-ink">{s.typicalPriceRange}</p>
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-muted">{s.dimensions}</p>
                  <p className="mt-2 text-sm text-charcoal-700">{s.pickupLoads}</p>
                  <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
                    {s.yards}-yard specs →
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Search local haulers */}
        <section className="border-2 border-charcoal-900 bg-charcoal-900 p-6 text-white sm:p-8">
          <p className="eyebrow text-brand-400">Ready to book?</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight sm:text-3xl">
            Compare local dumpster haulers by city or ZIP
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-charcoal-200">
            Enter your ZIP code or metro to view direct hauler phone numbers, container availability,
            and municipal street-permit notes.
          </p>
          <div className="mt-5 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm />
          </div>
          <HeroQuoteCta context="cubic_yard_calc" label="Compare Partner Dumpster Quotes" />
        </section>

        <PartnerQuoteBox context="calculator" slug="cubic-yard-calculator" />

        {/* FAQ */}
        <section className="card p-6">
          <p className="eyebrow text-brand-600">FAQ</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Cubic yard &amp; cubic feet FAQ
          </h2>
          <dl className="mt-5 space-y-5">
            {FAQS.map((f) => (
              <div key={f.question}>
                <dt className="font-semibold text-ink">{f.question}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-charcoal-700">{f.answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Related tools & guides */}
        <section className="card p-6">
          <p className="eyebrow text-brand-600">Related calculators &amp; guides</p>
          <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
            Keep planning your load
          </h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            <li>
              <Link to="/calculators/dumpster-weight-calculator">
                Dumpster &amp; shingle weight calculator
              </Link>
            </li>
            <li>
              <Link to="/sizes" hash="size-calculator">
                Project dumpster size estimator
              </Link>
            </li>
            <li>
              <Link to="/services/$slug" params={{ slug: 'small-dumpster-rental' }}>
                Small &amp; mini dumpster rentals (2–10 yd)
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'dumpster-size-guide' }}>
                Complete dumpster size guide
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'concrete-driveway-removal-dumpster-guide' }}>
                Concrete driveway removal math
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <MobileMonetizationBar context="cubic_yard_calc" slug="cubic-yard-calculator" />
    </>
  );
}
