import { createFileRoute, Link } from '@tanstack/react-router';
import { SearchForm } from '../../components/SearchForm';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  itemListJsonLd,
  pageSeoHead,
} from '../../lib/seo';
import { getAllSizeSpecs } from '../../lib/sizes';
import { safeJsonLdStringify } from '../../lib/urls';
import { Route as RootRoute } from '../__root';

const TITLE = 'Dumpster Rental Sizes (10–40 Yard): Dimensions & Prices';
const DESCRIPTION =
  'Compare 10, 12, 15, 20, 30 & 40 yard roll-off dumpster dimensions, pickup truck loads, weight allowances & 2026 prices before booking a local hauler.';

const HUB_FAQS = [
  {
    question: 'What is the most common residential dumpster size?',
    answer:
      'A 20-yard roll-off dumpster (roughly 22×8×4.5 ft, ~6 pickup loads) is the most popular residential size. It handles single-layer roof tear-offs, whole-home cleanouts, and multi-room remodels while offering the lowest cost per cubic yard for homeowners.',
  },
  {
    question: 'Should I rent a 10-yard, 12-yard, or 15-yard dumpster for a small project?',
    answer:
      'Choose a 10-yard box for single-car garage cleanouts, small bathroom remodels, or heavy concrete/dirt loads. Step up to a 12- or 15-yard container if you are clearing bulky furniture, tearing out flooring, or remodeling a kitchen — the extra space typically adds only $25–$75.',
  },
  {
    question: 'How do I avoid overpaying for the wrong dumpster size?',
    answer:
      'Match both volume and material density. Renting one size up almost always costs less than paying for a second haul, except with heavy debris like concrete, brick, or dirt where smaller 10-yard boxes prevent highway weight overages.',
  },
];

export const Route = createFileRoute('/_public/sizes/')({
  loader: () => ({ sizes: getAllSizeSpecs() }),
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
  const { sizes } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();

  const jsonLdItems = [
    itemListJsonLd(
      sizes.map((s) => ({
        name: `${s.label} (${s.dimensions})`,
        url: `${siteUrl}/sizes/${s.slug}`,
      })),
      'Roll-off dumpster sizes',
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
          <p className="eyebrow mt-6 text-brand-400">Roll-off container specs</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Dumpster rental <span className="text-brand-500">sizes</span> (10–40 yard)
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Compare exact dimensions, pickup-truck equivalents, included weight limits, and typical
            2026 local pricing across every residential and commercial roll-off size.
          </p>
          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm />
          </div>
        </div>
      </div>

      <div className="container-page space-y-12 py-12">
        <section>
          <p className="eyebrow text-brand-600">Side-by-side chart</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
            Roll-off dumpster dimensions &amp; cost comparison
          </h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-2 border-charcoal-900 text-left text-sm shadow-[4px_4px_0_0_#121417]">
              <thead>
                <tr className="border-b-2 border-charcoal-900 bg-charcoal-900 font-mono text-xs uppercase tracking-wider text-white">
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Typical dimensions</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Weight included</th>
                  <th className="px-4 py-3">Typical 7-day price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {sizes.map((s) => (
                  <tr key={s.slug}>
                    <td className="px-4 py-3 font-bold text-ink">
                      <Link
                        to="/sizes/$slug"
                        params={{ slug: s.slug }}
                        className="text-ink no-underline hover:text-brand-600"
                      >
                        {s.yards} yard →
                      </Link>
                    </td>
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

        <section>
          <p className="eyebrow text-brand-600">Detailed specs</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
            Explore each container size
          </h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sizes.map((s) => (
              <li key={s.slug}>
                <Link
                  to="/sizes/$slug"
                  params={{ slug: s.slug }}
                  className="card block h-full p-6 text-ink no-underline"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-4xl text-brand-500">
                      {s.yards}
                      <span className="ml-1 font-mono text-sm font-semibold uppercase text-muted">
                        yd
                      </span>
                    </p>
                    <p className="font-mono text-sm font-bold text-ink">{s.typicalPriceRange}</p>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-ink">{s.label} rental</h3>
                  <p className="mt-1 font-mono text-xs text-muted">{s.dimensions}</p>
                  <p className="mt-3 text-sm leading-relaxed text-charcoal-700">{s.tagline}</p>
                  <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
                    Specs, pricing &amp; FAQ →
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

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
    </>
  );
}
