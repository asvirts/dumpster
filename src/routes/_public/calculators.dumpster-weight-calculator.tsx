import { createFileRoute, Link } from '@tanstack/react-router';
import { DumpsterWeightCalculator } from '../../components/DumpsterWeightCalculator';
import {
  HeroQuoteCta,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { SearchForm } from '../../components/SearchForm';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  pageSeoHead,
  webApplicationJsonLd,
} from '../../lib/seo';
import { safeJsonLdStringify } from '../../lib/urls';
import {
  CONTAINER_WEIGHT_LIMITS,
  SHINGLE_WEIGHT_CHART,
} from '../../lib/weight-calculator';
import { Route as RootRoute } from '../__root';

const TITLE = 'Dumpster Weight Calculator: Shingle, Concrete & Debris Tons';
const DESCRIPTION =
  'Free dumpster weight & shingle weight calculator. Estimate tons for roofing squares, concrete slabs, drywall, lumber & junk to avoid $45–$100/ton overages.';

const FAQS = [
  {
    question: 'How much do asphalt roofing shingles weigh per square?',
    answer:
      'Standard 3-tab asphalt shingles weigh roughly 230–250 lbs per roofing square (100 sq ft), architectural/dimensional shingles weigh 300–360 lbs per square, and luxury/heavyweight shingles run 400–450+ lbs per square. A 25-square single-layer architectural roof weighs about 4.1 tons; a two-layer tear-off doubles that to over 8 tons.',
  },
  {
    question: 'What are typical dumpster weight limits by size?',
    answer:
      'Most residential quotes include 1–3 tons on a 10-yard roll-off, 2–3 tons on a 15-yard, 2–4 tons on a 20-yard, 3–5 tons on a 30-yard, and 4–6 tons on a 40-yard container. Maximum legal highway haul limits top out around 8–10 tons total depending on state DOT axle laws.',
  },
  {
    question: 'How much does concrete weigh in a dumpster?',
    answer:
      'Solid concrete weighs roughly 150 lbs per cubic foot (4,050 lbs or ~2.025 tons per solid cubic yard), and broken concrete weighs 2,000–2,500 lbs per loose cubic yard. A standard 20×20 ft (400 sq ft) 4-inch driveway weighs about 10 tons—the maximum safe payload for a dedicated 10-yard heavy-debris lowboy container.',
  },
  {
    question: 'How much do dumpster weight overage fees cost?',
    answer:
      'Landfill overage fees typically run $45 to $100+ per ton above your included allowance (lower in Midwest/Southern markets and higher in coastal metros). Always ask whether your local hauler prorates partial tons or rounds up to the next full ton.',
  },
  {
    question: 'Can rainwater make my dumpster go over its weight limit?',
    answer:
      'Yes. One inch of rain falling into an open 20-yard dumpster (22×8 ft) adds roughly 900 lbs of water if absorbed by drywall, carpet pads, mattresses, or cardboard. Covering your container with a tarp ahead of rainstorms prevents surprise scale-ticket charges.',
  },
];

export const Route = createFileRoute('/_public/calculators/dumpster-weight-calculator')({
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: () =>
    pageSeoHead({
      path: '/calculators/dumpster-weight-calculator',
      title: TITLE,
      description: DESCRIPTION,
    }),
  component: DumpsterWeightCalculatorPage,
});

function DumpsterWeightCalculatorPage() {
  const { siteUrl } = RootRoute.useLoaderData();
  const pageUrl = `${siteUrl}/calculators/dumpster-weight-calculator`;

  const jsonLdItems = [
    webApplicationJsonLd({
      name: 'Dumpster & Shingle Weight Calculator',
      description: DESCRIPTION,
      url: pageUrl,
      siteUrl,
    }),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Calculators', url: `${siteUrl}/calculators` },
      { name: 'Dumpster Weight Calculator', url: pageUrl },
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
            <span className="text-brand-400">Dumpster Weight Calculator</span>
          </nav>

          <p className="eyebrow mt-6 text-brand-400">Debris tonnage &amp; shingle estimator</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            <span className="text-brand-500">Dumpster</span> &amp; Shingle Weight Calculator
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-charcoal-200">
            Calculate debris weight in pounds and short tons for asphalt roofing shingles (by
            squares &amp; layers), concrete/asphalt slabs, drywall sheets, framing lumber, household
            junk, and yard waste—then compare against typical 1–6 ton dumpster limits to avoid
            overage fees.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a href="#dumpster-weight-calculator" className="btn-primary">
              Calculate Load Weight ↓
            </a>
            <Link to="/calculators/cubic-yard-calculator" className="btn-outline-light">
              Need Cubic Yard Volume? →
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        <DumpsterWeightCalculator id="dumpster-weight-calculator" />

        {/* Asphalt Shingle Weight Chart */}
        <section>
          <p className="eyebrow text-brand-600">Roofing tear-off reference</p>
          <h2
            id="shingle-chart-heading"
            className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl"
          >
            Asphalt shingle weight chart (1 vs. 2 layers)
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            One roofing square covers 100 sq ft of roof surface. Architectural shingles weigh ~330
            lbs/square vs. ~240 lbs/square for 3-tab. Compare local roofing haulers on our{' '}
            <Link
              to="/services/$slug"
              params={{ slug: 'roofing-dumpster-rental' }}
              className="font-semibold text-brand-600"
            >
              roofing dumpster rental hub
            </Link>
            .
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="shingle-chart-heading"
            className="mt-5 overflow-x-auto"
          >
            <table className="w-full border-2 border-charcoal-900 text-left text-sm shadow-[4px_4px_0_0_#121417]">
              <caption className="sr-only">
                Asphalt shingle tear-off weights in tons by roofing squares for 3-tab, architectural
                1-layer, and architectural 2-layer roofs.
              </caption>
              <thead>
                <tr className="border-b-2 border-charcoal-900 bg-charcoal-900 font-mono text-xs uppercase tracking-wider text-white">
                  <th scope="col" className="px-4 py-3">
                    Roof size
                  </th>
                  <th scope="col" className="px-4 py-3">
                    3-tab (1 layer)
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Architectural (1 layer)
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Architectural (2 layers)
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Typical container
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {SHINGLE_WEIGHT_CHART.map((row) => (
                  <tr key={row.squares}>
                    <th scope="row" className="px-4 py-3 font-mono font-bold text-ink">
                      {row.squares} sq ({row.roofSqFt.toLocaleString()} sq ft)
                    </th>
                    <td className="px-4 py-3 font-mono text-charcoal-700">
                      ~{row.threeTab1LayerTons.toFixed(1)} tons
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-ink">
                      ~{row.arch1LayerTons.toFixed(1)} tons
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-brand-700">
                      ~{row.arch2LayerTons.toFixed(1)} tons
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to="/sizes/$slug"
                        params={{ slug: row.sizeSlug }}
                        className="font-semibold text-brand-600 no-underline hover:underline"
                      >
                        {row.recommendedSize} →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Typical Container Weight Limits Table */}
        <section>
          <p className="eyebrow text-brand-600">2027 container weight caps</p>
          <h2
            id="weight-limits-heading"
            className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl"
          >
            Standard dumpster weight limits (10–40 yard)
          </h2>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="weight-limits-heading"
            className="mt-5 overflow-x-auto"
          >
            <table className="w-full border-2 border-charcoal-900 text-left text-sm shadow-[4px_4px_0_0_#121417]">
              <caption className="sr-only">
                Typical included weight allowances and maximum legal road-haul limits for 10 to 40
                yard roll-off dumpsters.
              </caption>
              <thead>
                <tr className="border-b-2 border-charcoal-900 bg-charcoal-900 font-mono text-xs uppercase tracking-wider text-white">
                  <th scope="col" className="px-4 py-3">
                    Dumpster size
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Included weight cap
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Standard max haul
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Heavy / clean-load max
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {CONTAINER_WEIGHT_LIMITS.map((c) => (
                  <tr key={c.slug}>
                    <th scope="row" className="px-4 py-3 font-bold text-ink">
                      <Link
                        to="/sizes/$slug"
                        params={{ slug: c.slug }}
                        className="text-ink no-underline hover:text-brand-600"
                      >
                        {c.label} →
                      </Link>
                    </th>
                    <td className="px-4 py-3 font-mono font-bold text-brand-700">
                      {c.includedMinTons}–{c.includedMaxTons} tons
                    </td>
                    <td className="px-4 py-3 font-mono text-charcoal-700">~{c.maxRoadTons} tons</td>
                    <td className="px-4 py-3 font-mono text-charcoal-700">
                      {c.slug === '10-yard'
                        ? `Up to ${c.heavyBoxCapTons} tons (lowboy)`
                        : `~${c.heavyBoxCapTons} tons`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Search local haulers */}
        <section className="border-2 border-charcoal-900 bg-charcoal-900 p-6 text-white sm:p-8">
          <p className="eyebrow text-brand-400">Confirm included tonnage locally</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight sm:text-3xl">
            Compare local dumpster haulers &amp; weight caps
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-charcoal-200">
            Included tonnage varies widely by city and hauler. Search your ZIP code to compare
            direct local operators and clean-load heavy-debris pricing.
          </p>
          <div className="mt-5 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm />
          </div>
          <HeroQuoteCta context="weight_calc" label="Compare Partner Dumpster Quotes" />
        </section>

        <PartnerQuoteBox context="calculator" slug="dumpster-weight-calculator" />

        {/* FAQ */}
        <section className="card p-6">
          <p className="eyebrow text-brand-600">FAQ</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Dumpster &amp; shingle weight FAQ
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

        {/* Related links */}
        <section className="card p-6">
          <p className="eyebrow text-brand-600">Related calculators &amp; guides</p>
          <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
            Deep-dive weight &amp; debris guides
          </h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            <li>
              <Link to="/calculators/cubic-yard-calculator">Cubic yard calculator</Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'dumpster-weight-limits-and-overage-fees' }}>
                Dumpster weight limits &amp; overage fees
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'roof-tear-off-dumpster-size' }}>
                Roof tear-off dumpster size guide
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'can-you-put-concrete-in-a-dumpster' }}>
                Can you put concrete in a dumpster?
              </Link>
            </li>
            <li>
              <Link to="/services/$slug" params={{ slug: 'concrete-dumpster-rental' }}>
                Concrete &amp; dirt dumpster rentals
              </Link>
            </li>
            <li>
              <Link to="/services/$slug" params={{ slug: 'roofing-dumpster-rental' }}>
                Roofing dumpster rentals
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <MobileMonetizationBar context="weight_calc" slug="dumpster-weight-calculator" />
    </>
  );
}
