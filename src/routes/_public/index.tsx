import { createFileRoute, Link, useRouteContext } from '@tanstack/react-router';
import { SearchForm } from '../../components/SearchForm';
import { BRAND, DUMPSTER_SIZES, SIZE_GUIDE } from '../../lib/constants';
import {
  faqJsonLd,
  organizationJsonLd,
  pageTitle,
  webSiteJsonLd,
} from '../../lib/seo';
import { safeJsonLdStringify } from '../../lib/urls';
import { getHomeData } from '../../server/public';
import { Route as RootRoute } from '../__root';

const FAQS = [
  {
    question: 'How much does a dumpster rental cost?',
    answer: `Most residential roll-off dumpster rentals run $325–$700 depending on container size, your city, included tonnage, and dump fees. Every operator on ${BRAND.name} lists a typical price range, and you should always confirm an all-in quote that includes delivery, rental days, tonnage, and overage before booking.`,
  },
  {
    question: 'What size dumpster do I need?',
    answer:
      'A 10-yard dumpster fits small cleanouts and bathroom remodels, a 20-yard handles roof tear-offs and whole-home cleanouts, and 30–40 yard containers suit major renovations and new construction. Our size guide matches common projects to each container size.',
  },
  {
    question: 'Do I need a permit for a dumpster?',
    answer: `Usually only for street placement. Most cities require a right-of-way permit if the container sits on a public street, while driveway placement typically needs no permit. Each city page on ${BRAND.name} includes local permit notes so you know before you book.`,
  },
  {
    question: 'What can I put in a rented dumpster?',
    answer:
      'Most construction debris, household junk, yard waste, roofing, and concrete are accepted — but tires, batteries, paint, and hazardous materials are almost always prohibited. Accepted materials are listed on every operator profile.',
  },
  {
    question: 'How fast can I get a dumpster delivered?',
    answer:
      'Many verified operators offer same-day or next-day delivery when inventory allows. Use the same-day filter on search to see only operators who list that capability in your area.',
  },
  {
    question: 'Why book through a verified local operator instead of a broker?',
    answer: `Brokers take your order and sub it out — often with markup and murky accountability. ${BRAND.name} hides brokers by default and shows a last-verified date on every listing, so you book direct with the company that actually drops the container.`,
  },
];

const HOME_TITLE = pageTitle('Dumpster Rentals Near You');
const HOME_DESCRIPTION =
  'Compare verified local dumpster rentals near you. Transparent pricing ranges, real operators, permit notes, and driveway-safe options — brokers hidden by default.';

export const Route = createFileRoute('/_public/')({
  loader: async () => getHomeData(),
  head: () => ({
    meta: [
      { title: HOME_TITLE },
      { name: 'description', content: HOME_DESCRIPTION },
      { property: 'og:title', content: HOME_TITLE },
      { property: 'og:description', content: HOME_DESCRIPTION },
      { name: 'twitter:title', content: HOME_TITLE },
      { name: 'twitter:description', content: HOME_DESCRIPTION },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { cities } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();
  void useRouteContext;

  const jsonLdItems = [
    organizationJsonLd(siteUrl),
    webSiteJsonLd(siteUrl),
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

      {/* Hero */}
      <section className="relative overflow-hidden bg-charcoal-900 text-white">
        <div className="container-page py-16 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow text-brand-400">Verified local operators — no broker noise</p>
            <h1 className="mt-4 font-display text-4xl uppercase leading-[1.05] tracking-tight sm:text-6xl">
              Find verified <span className="text-brand-500">dumpster rentals</span> near you
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-charcoal-200">
              {BRAND.tagline}. Compare sizes, materials, driveway-safe options, and local permit
              notes before you book.
            </p>
            <div className="mx-auto mt-8 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3 shadow-[6px_6px_0_0_#ff4d00]">
              <SearchForm />
            </div>
            <p className="mt-4 font-mono text-xs uppercase tracking-widest text-charcoal-400">
              City, state, or ZIP — brokers hidden by default
            </p>
          </div>
        </div>
        <div className="hazard-bar" aria-hidden="true" />
      </section>

      {/* Trust strip */}
      <section className="border-b-2 border-charcoal-900 bg-brand-500">
        <div className="container-page grid grid-cols-1 divide-y-2 divide-charcoal-900/20 py-6 text-center sm:grid-cols-3 sm:divide-x-2 sm:divide-y-0">
          <div className="py-3 sm:py-0">
            <p className="font-display text-3xl text-white">{cities.length}</p>
            <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-900">
              Priority metros
            </p>
          </div>
          <div className="py-3 sm:py-0">
            <p className="font-display text-3xl text-white">100%</p>
            <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-900">
              Verified listings by default
            </p>
          </div>
          <div className="py-3 sm:py-0">
            <p className="font-display text-3xl text-white">$0</p>
            <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-900">
              Broker markup — book direct
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-16">
        <p className="eyebrow text-brand-600">How it works</p>
        <h2 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
          Three steps to a container on site
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <div className="card p-6">
            <p className="font-display text-5xl text-brand-500">01</p>
            <h3 className="mt-4 text-lg font-bold text-ink">Search your city or ZIP</h3>
            <p className="mt-2 text-sm text-muted">
              We match you with operators who actually serve your area — with local pricing bands
              and permit notes up front.
            </p>
          </div>
          <div className="card p-6">
            <p className="font-display text-5xl text-brand-500">02</p>
            <h3 className="mt-4 text-lg font-bold text-ink">Compare verified operators</h3>
            <p className="mt-2 text-sm text-muted">
              Filter by size, material, driveway-safe, and same-day. Every listing shows a
              last-verified date.
            </p>
          </div>
          <div className="card p-6">
            <p className="font-display text-5xl text-brand-500">03</p>
            <h3 className="mt-4 text-lg font-bold text-ink">Book direct</h3>
            <p className="mt-2 text-sm text-muted">
              Call or request a quote straight from the operator. No middleman, no markup, no
              surprises on tonnage.
            </p>
          </div>
        </div>
      </section>

      {/* Sizes */}
      <section className="border-y-2 border-charcoal-900 bg-charcoal-900 py-16 text-white">
        <div className="container-page">
          <p className="eyebrow text-brand-400">Roll-off sizes</p>
          <h2 className="mt-2 font-display text-3xl uppercase tracking-tight sm:text-4xl">
            Pick your container
          </h2>
          <p className="mt-3 max-w-2xl text-charcoal-300">
            From garage cleanouts to new construction — match the project to the yardage before you
            overpay for air.
          </p>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {DUMPSTER_SIZES.map((s) => (
              <li key={s}>
                <Link
                  to="/search"
                  search={{ size: String(s) }}
                  className="group block border-2 border-charcoal-600 bg-charcoal-800 p-5 text-white no-underline transition hover:border-brand-500 hover:bg-charcoal-700"
                >
                  <p className="font-display text-5xl text-brand-500 transition group-hover:text-brand-400">
                    {s}
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-300">
                    Yard
                  </p>
                  <p className="mt-3 text-sm text-charcoal-200">{SIZE_GUIDE[s]}</p>
                  <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-widest text-brand-400">
                    Find {s}-yard near you →
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Priority cities */}
      <section className="container-page py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-brand-600">Service areas</p>
            <h2 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
              Dumpster rentals by city
            </h2>
            <p className="mt-2 text-muted">
              Deep local coverage first — pricing bands, permit notes, and placement tips for every
              metro.
            </p>
          </div>
          <Link to="/search" className="btn-secondary">
            Browse all
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {cities.map((c) => (
            <li key={c.id}>
              <Link
                to="/dumpster-rental/$state/$city"
                params={{ state: c.stateSlug, city: c.slug }}
                className="card block p-4 text-ink no-underline"
              >
                <span className="block border-l-4 border-brand-500 pl-3">
                  <span className="block font-bold">{c.name}</span>
                  <span className="mt-0.5 block font-mono text-xs uppercase tracking-widest text-muted">
                    {c.state}
                  </span>
                </span>
                <span className="mt-3 block font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
                  View operators →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Guides */}
      <section className="border-y-2 border-charcoal-900 bg-charcoal-100 py-16">
        <div className="container-page">
          <p className="eyebrow text-brand-600">Read first, book smart</p>
          <h2 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
            Dumpster rental guides
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <Link
              to="/guides/$slug"
              params={{ slug: 'dumpster-size-guide' }}
              className="card block p-6 text-ink no-underline"
            >
              <p className="eyebrow text-muted">Basics</p>
              <h3 className="mt-2 text-lg font-bold">Dumpster size guide</h3>
              <p className="mt-2 text-sm text-muted">
                Match project scope to 10–40 yard containers.
              </p>
            </Link>
            <Link
              to="/guides/$slug"
              params={{ slug: 'what-can-go-in-a-dumpster' }}
              className="card block p-6 text-ink no-underline"
            >
              <p className="eyebrow text-muted">Basics</p>
              <h3 className="mt-2 text-lg font-bold">What can go in a dumpster</h3>
              <p className="mt-2 text-sm text-muted">
                Allowed materials and common prohibited items.
              </p>
            </Link>
            <Link
              to="/guides/$slug"
              params={{ slug: 'dumpster-permits-overview' }}
              className="card block p-6 text-ink no-underline"
            >
              <p className="eyebrow text-muted">Local</p>
              <h3 className="mt-2 text-lg font-bold">Permit overview</h3>
              <p className="mt-2 text-sm text-muted">
                When you need a permit for street placement.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page py-16">
        <div className="max-w-3xl">
          <p className="eyebrow text-brand-600">FAQ</p>
          <h2 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
            Dumpster rental questions, answered
          </h2>
          <div className="mt-8 divide-y-2 divide-charcoal-900 border-2 border-charcoal-900 bg-white shadow-[4px_4px_0_0_#121417]">
            {FAQS.map((f) => (
              <details key={f.question} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-bold text-ink transition hover:bg-brand-50 [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <span
                    className="shrink-0 font-mono text-xl font-bold text-brand-500 transition group-open:rotate-45"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="border-t border-border px-5 pb-5 pt-4 text-sm leading-relaxed text-charcoal-700">
                  {f.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
