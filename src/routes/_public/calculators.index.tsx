import { createFileRoute, Link } from '@tanstack/react-router';
import { DumpsterSizeEstimator } from '../../components/DumpsterSizeEstimator';
import {
  HeroQuoteCta,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { SearchForm } from '../../components/SearchForm';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  itemListJsonLd,
  pageSeoHead,
} from '../../lib/seo';
import { safeJsonLdStringify } from '../../lib/urls';
import { Route as RootRoute } from '../__root';

const TITLE = 'Dumpster Calculators: Cubic Yards, Weight & Size Tools';
const DESCRIPTION =
  'Free dumpster rental calculators for cubic yards, cubic feet, asphalt shingle weight, concrete slab tonnage, and roll-off container sizing in 2027.';

const CALCULATOR_CARDS = [
  {
    to: '/calculators/cubic-yard-calculator' as const,
    eyebrow: 'Volume & conversion tool',
    title: 'Cubic Yard Calculator',
    blurb:
      'Enter Length × Width × Height in feet or inches to convert cubic feet to cubic yards (27 cu ft = 1 cu yd), pickup truck loads, and recommended roll-off size.',
    metrics: 'L × W × H → cu ft, cu yd & 10–40 yd match',
  },
  {
    to: '/calculators/dumpster-weight-calculator' as const,
    eyebrow: 'Tonnage & shingle tool',
    title: 'Dumpster & Shingle Weight Calculator',
    blurb:
      'Estimate total pounds and tons for asphalt roofing squares (1–3 layers), concrete/asphalt slabs, drywall sheets, framing lumber, household junk, and yard waste.',
    metrics: 'Checks 1–6 ton base caps & overage fees',
  },
] as const;

const HUB_FAQS = [
  {
    question: 'Which dumpster calculator should I use first?',
    answer:
      'Use the Cubic Yard Calculator if you have measured a debris pile, room, or slab in feet or inches and want to convert cubic feet to cubic yards. Use the Dumpster Weight Calculator for dense materials like asphalt roofing shingles, concrete, brick, or dirt where tonnage limits matter more than volume.',
  },
  {
    question: 'How many cubic feet are in a cubic yard?',
    answer:
      'There are exactly 27 cubic feet in 1 cubic yard (3 ft × 3 ft × 3 ft = 27 cu ft). A 10-yard dumpster holds 270 cubic feet, a 20-yard dumpster holds 540 cubic feet, and a 30-yard dumpster holds 810 cubic feet.',
  },
  {
    question: 'Why do I need to check debris weight if my load fits by volume?',
    answer:
      'Every dumpster quote includes a set weight allowance (typically 1–6 tons depending on size), and DOT highway axle laws cap most roll-off trucks around 8–10 tons total. Heavy shingles, concrete, dirt, or wet drywall can trigger $45–$100/ton overage fees or refused pickups even when the container is half empty.',
  },
];

export const Route = createFileRoute('/_public/calculators/')({
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: () =>
    pageSeoHead({
      path: '/calculators',
      title: TITLE,
      description: DESCRIPTION,
    }),
  component: CalculatorsIndexPage,
});

function CalculatorsIndexPage() {
  const { siteUrl } = RootRoute.useLoaderData();

  const jsonLdItems = [
    itemListJsonLd(
      [
        {
          name: 'Cubic Yard Calculator',
          url: `${siteUrl}/calculators/cubic-yard-calculator`,
        },
        {
          name: 'Dumpster & Shingle Weight Calculator',
          url: `${siteUrl}/calculators/dumpster-weight-calculator`,
        },
        {
          name: 'Dumpster Size Estimator',
          url: `${siteUrl}/calculators#size-estimator`,
        },
      ],
      'Free dumpster rental calculators',
    ),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Calculators', url: `${siteUrl}/calculators` },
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
            <span className="text-brand-400">Calculators</span>
          </nav>
          <p className="eyebrow mt-6 text-brand-400">Free planning tools</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Dumpster rental <span className="text-brand-500">calculators</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Measure cubic yards from feet or inches, estimate shingle and concrete weight in tons,
            and match your cleanout or remodel to the exact roll-off container size before booking.
          </p>
          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm />
          </div>
          <HeroQuoteCta context="calculator_hub" label="Compare Free Dumpster Quotes" />
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        <section>
          <p className="eyebrow text-brand-600">Volume &amp; weight calculators</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
            Choose a calculator
          </h2>
          <ul className="mt-6 grid gap-6 md:grid-cols-2">
            {CALCULATOR_CARDS.map((card) => (
              <li key={card.to}>
                <article className="card group relative flex h-full flex-col justify-between p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                  <div>
                    <p className="eyebrow text-brand-600">{card.eyebrow}</p>
                    <h3 className="mt-2 font-display text-2xl uppercase tracking-tight text-ink">
                      <Link
                        to={card.to}
                        className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                      >
                        {card.title}
                      </Link>
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-charcoal-700">{card.blurb}</p>
                  </div>
                  <div className="mt-5 border-t border-border pt-4">
                    <p className="font-mono text-xs font-semibold text-muted">{card.metrics}</p>
                    <span
                      aria-hidden="true"
                      className="mt-2 block font-mono text-xs font-bold uppercase tracking-widest text-brand-600 group-hover:text-brand-700"
                    >
                      Open calculator →
                    </span>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>

        <DumpsterSizeEstimator id="size-estimator" />

        <PartnerQuoteBox context="calculator" />

        <section className="card p-6">
          <p className="eyebrow text-brand-600">FAQ</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Dumpster volume &amp; weight math FAQ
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

        <section className="card p-6">
          <p className="eyebrow text-brand-600">Next steps</p>
          <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
            Size specs, services &amp; planning guides
          </h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            <li>
              <Link to="/sizes">Compare all 2–40 yd dumpster sizes</Link>
            </li>
            <li>
              <Link to="/services/$slug" params={{ slug: 'small-dumpster-rental' }}>
                Small &amp; mini dumpster rentals
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'dumpster-size-guide' }}>
                Complete dumpster size guide
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'dumpster-weight-limits-and-overage-fees' }}>
                Dumpster weight limits &amp; overage fees
              </Link>
            </li>
            <li>
              <Link to="/guides/$slug" params={{ slug: 'how-much-do-dumpster-rentals-cost' }}>
                2027 dumpster rental prices
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <MobileMonetizationBar context="calculator_hub" />
    </>
  );
}
