import { createFileRoute, Link, useRouteContext } from '@tanstack/react-router';
import {
  HeroQuoteCta,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { SearchForm } from '../../components/SearchForm';
import { getDefaultProjectCategories } from '../../lib/angi-links';
import { BRAND } from '../../lib/constants';
import { hreflangLinks } from '../../lib/es';
import { faqs as HOME_FAQS } from '../../lib/home-faqs';
import {
  faqJsonLd,
  HOME_PAGE_DESCRIPTION,
  HOME_PAGE_TITLE,
  organizationJsonLd,
  pageSeoHead,
  webSiteJsonLd,
} from '../../lib/seo';
import { getAllServiceSpecs } from '../../lib/services';
import { getCommercialSizeSpecs, getRollOffSizeSpecs } from '../../lib/sizes';
import { safeJsonLdStringify } from '../../lib/urls';
import { getHomeData } from '../../server/public';
import { Route as RootRoute } from '../__root';

export const Route = createFileRoute('/_public/')({
  loader: async () => getHomeData(),
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: () =>
    pageSeoHead({
      path: '/',
      title: HOME_PAGE_TITLE,
      description: HOME_PAGE_DESCRIPTION,
      alternates: hreflangLinks('/'),
    }),
  component: HomePage,
});

function HomePage() {
  const { cities, states } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();
  void useRouteContext;

  const jsonLdItems = [
    organizationJsonLd(siteUrl),
    webSiteJsonLd(siteUrl),
    faqJsonLd(HOME_FAQS),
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
            <p className="eyebrow text-brand-400">Compare local dumpster rentals &amp; pricing</p>
            <h1 className="mt-4 font-display text-4xl uppercase leading-[1.05] tracking-tight sm:text-6xl">
              Find local <span className="text-brand-500">dumpster rentals</span> near you
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-charcoal-200">
              {BRAND.tagline}. Compare sizes, materials, driveway-safe options, and local permit
              notes before you book.
            </p>
            <div className="mx-auto mt-8 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3 shadow-[6px_6px_0_0_#ff4d00]">
              <SearchForm />
            </div>
            <div className="flex justify-center">
              <HeroQuoteCta context="home" label="Compare Free Local Dumpster Quotes" />
            </div>
            <p className="mt-4 font-mono text-xs uppercase tracking-widest text-charcoal-400">
              Enter a city, state, or ZIP to compare local specs and request free quotes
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
            <p className="font-display text-3xl text-white">Direct</p>
            <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-900">
              Local haulers prioritized
            </p>
          </div>
          <div className="py-3 sm:py-0">
            <p className="font-display text-3xl text-white">Free Quotes</p>
            <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-900">
              Compare local options fast
            </p>
          </div>
        </div>
      </section>

      {/* Quote CTA Band */}
      <section className="container-page pt-12">
        <PartnerQuoteBox context="home" />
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
              Browse operators serving your metro with local pricing bands and municipal permit
              notes up front.
            </p>
          </div>
          <div className="card p-6">
            <p className="font-display text-5xl text-brand-500">02</p>
            <h3 className="mt-4 text-lg font-bold text-ink">Compare sizes &amp; specs</h3>
            <p className="mt-2 text-sm text-muted">
              Filter by yardage, material, driveway-safe, and same-day availability before you
              request quotes.
            </p>
          </div>
          <div className="card p-6">
            <p className="font-display text-5xl text-brand-500">03</p>
            <h3 className="mt-4 text-lg font-bold text-ink">Call directly or compare quotes</h3>
            <p className="mt-2 text-sm text-muted">
              Call or visit local haulers directly from their listing profile, or request
              competing bids through our partner network.
            </p>
          </div>
        </div>
      </section>

      {/* Sizes */}
      <section className="border-y-2 border-charcoal-900 bg-charcoal-900 py-16 text-white">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-brand-400">Roll-off &amp; commercial sizes</p>
              <h2 className="mt-2 font-display text-3xl uppercase tracking-tight sm:text-4xl">
                Pick your container &amp; compare prices
              </h2>
              <p className="mt-3 max-w-2xl text-charcoal-300">
                Compare 10- to 40-yard roll-off dumpsters for cleanouts and construction, plus
                2–8 yard commercial front-load bins for businesses.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link to="/calculators/cubic-yard-calculator" className="btn-primary">
                Cubic yard calculator
              </Link>
              <Link to="/calculators/dumpster-weight-calculator" className="btn-outline-light">
                Weight calculator
              </Link>
              <Link to="/sizes" className="btn-outline-light">
                Compare all sizes (2–40 yd)
              </Link>
            </div>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {getRollOffSizeSpecs().map((s) => (
              <li key={s.slug}>
                <article className="group relative flex h-full flex-col border-2 border-charcoal-600 bg-charcoal-800 p-5 text-white transition hover:border-brand-500 hover:bg-charcoal-700 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-400">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-4xl text-brand-500 transition group-hover:text-brand-400">
                      <Link
                        to="/sizes/$slug"
                        params={{ slug: s.slug }}
                        className="text-brand-500 no-underline transition after:absolute after:inset-0 group-hover:text-brand-400 hover:text-brand-400 focus-visible:outline-none"
                      >
                        {s.yards}
                        <span className="ml-1 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-300">
                          Yard
                        </span>
                        <span className="sr-only"> dumpster rental</span>
                      </Link>
                    </h3>
                    <p className="font-mono text-xs font-bold text-charcoal-200">
                      {s.typicalPriceRange}
                    </p>
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-charcoal-400">{s.dimensions}</p>
                  <p className="mt-2.5 text-sm text-charcoal-200">{s.tagline}</p>
                  <span
                    aria-hidden="true"
                    className="mt-auto pt-4 font-mono text-xs font-semibold uppercase tracking-widest text-brand-400"
                  >
                    {s.yards}-yard specs &amp; pricing →
                  </span>
                </article>
              </li>
            ))}
          </ul>
          <p className="mt-8 flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm text-charcoal-300">
            <span>Weekly pickup for a business:</span>
            {getCommercialSizeSpecs().map((s) => (
              <Link
                key={s.slug}
                to="/sizes/$slug"
                params={{ slug: s.slug }}
                className="font-semibold text-brand-400 hover:text-brand-500"
              >
                {s.yards} yard dumpster
              </Link>
            ))}
          </p>
        </div>
      </section>

      {/* Services by project & debris */}
      <section className="container-page pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-brand-600">By project &amp; debris type</p>
            <h2 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
              Specialized dumpster rentals
            </h2>
            <p className="mt-2 max-w-2xl text-muted">
              Match weight rules and local pricing for residential cleanouts, construction sites,
              concrete, roofing, yard waste, commercial service, and same-day drops.
            </p>
          </div>
          <Link to="/services" className="btn-secondary">
            All services
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {getAllServiceSpecs().map((svc) => (
            <li key={svc.slug}>
              <article className="card group relative flex h-full flex-col p-5 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                <p className="eyebrow text-brand-600">{svc.eyebrow}</p>
                <h3 className="mt-2 text-base font-bold text-ink">
                  <Link
                    to="/services/$slug"
                    params={{ slug: svc.slug }}
                    className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                  >
                    {svc.name}
                  </Link>
                </h3>
                <p className="mt-2 font-mono text-xs font-bold text-charcoal-700">
                  {svc.typicalPriceRange}
                </p>
                <span
                  aria-hidden="true"
                  className="mt-auto pt-3 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600 group-hover:text-brand-700"
                >
                  Compare specs &amp; haulers →
                </span>
              </article>
            </li>
          ))}
        </ul>
      </section>

      {/* Related home project contractors */}
      <section className="container-page pt-12">
        <ProjectProsBox
          context="home"
          categories={getDefaultProjectCategories(6)}
          heading="Planning a bigger project? Compare local pros"
          subtext="Renting a dumpster for a roof tear-off, remodel, siding job, deck replacement, driveway pour, or move? Compare free quotes from local contractors too."
        />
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
              Local pricing bands, municipal permit notes, and placement tips for every metro.
            </p>
          </div>
          <Link to="/search" rel="nofollow" className="btn-secondary">
            Browse all
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {cities.map((c) => (
            <li key={c.id}>
              <article className="card group relative p-4 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                <div className="border-l-4 border-brand-500 pl-3">
                  <h3 className="font-bold text-ink">
                    <Link
                      to="/dumpster-rental/$state/$city"
                      params={{ state: c.stateSlug, city: c.slug }}
                      className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                    >
                      {c.name}
                      <span className="sr-only">, {c.state}</span>
                    </Link>
                  </h3>
                  <p
                    aria-hidden="true"
                    className="mt-0.5 font-mono text-xs uppercase tracking-widest text-muted"
                  >
                    {c.state}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="mt-3 block font-mono text-xs font-semibold uppercase tracking-widest text-brand-600 group-hover:text-brand-700"
                >
                  View operators →
                </span>
              </article>
            </li>
          ))}
        </ul>

        {states.length > 0 && (
          <div className="mt-12 border-t-2 border-charcoal-200 pt-10">
            <p className="eyebrow text-brand-600">State directories</p>
            <h3 className="mt-2 font-display text-2xl uppercase tracking-tight text-ink">
              Browse dumpster rentals by state
            </h3>
            <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
              {states.map((s) => (
                <li key={s.slug}>
                  <Link
                    to="/dumpster-rental/$state"
                    params={{ state: s.slug }}
                    className="flex items-center justify-between border-2 border-charcoal-200 bg-white px-3 py-2 text-sm font-semibold text-ink no-underline transition hover:border-charcoal-900 hover:bg-brand-50 hover:text-brand-700"
                  >
                    <span>{s.name}</span>
                    <span className="font-mono text-[11px] uppercase text-muted">{s.abbr}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Guides */}
      <section className="border-y-2 border-charcoal-900 bg-charcoal-100 py-16">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-brand-600">Read first, book smart</p>
              <h2 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
                Dumpster rental guides
              </h2>
            </div>
            <Link to="/guides" className="btn-secondary">
              All guides
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <article className="card group relative p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
              <p className="eyebrow text-muted">Pricing</p>
              <h3 className="mt-2 text-lg font-bold">
                <Link
                  to="/guides/$slug"
                  params={{ slug: 'how-much-do-dumpster-rentals-cost' }}
                  className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                >
                  How much do dumpster rentals cost
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted">
                Typical $250–$850 local prices by size, weight limits, and fees to watch for.
              </p>
            </article>
            <article className="card group relative p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
              <p className="eyebrow text-muted">Comparison</p>
              <h3 className="mt-2 text-lg font-bold">
                <Link
                  to="/guides/$slug"
                  params={{ slug: 'dumpster-rental-vs-junk-removal' }}
                  className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                >
                  Dumpster rental vs. junk removal
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted">
                1-800-GOT-JUNK?, LoadUp &amp; Junk King prices compared to a local roll-off.
              </p>
            </article>
            <article className="card group relative p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
              <p className="eyebrow text-muted">Comparison</p>
              <h3 className="mt-2 text-lg font-bold">
                <Link
                  to="/guides/$slug"
                  params={{ slug: 'bagster-vs-dumpster-rental' }}
                  className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                >
                  Bagster vs. 10-yard dumpster
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted">
                Real WM Bagster pickup costs vs. local driveway roll-off capacity.
              </p>
            </article>
            <article className="card group relative p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
              <p className="eyebrow text-muted">Comparison</p>
              <h3 className="mt-2 text-lg font-bold">
                <Link
                  to="/guides/$slug"
                  params={{ slug: 'dumpster-trailer-vs-roll-off' }}
                  className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                >
                  Dumpster trailer vs. roll-off
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted">
                Rubber-wheel driveway protection, tight-alley access, and weight caps compared.
              </p>
            </article>
            <article className="card group relative p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
              <p className="eyebrow text-muted">Comparison</p>
              <h3 className="mt-2 text-lg font-bold">
                <Link
                  to="/guides/$slug"
                  params={{ slug: 'waste-management-vs-local-dumpster-rental' }}
                  className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                >
                  Waste Management vs. local haulers
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted">
                Compare national waste brands, brokers &amp; independent local operators.
              </p>
            </article>
            <article className="card group relative p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
              <p className="eyebrow text-muted">Basics</p>
              <h3 className="mt-2 text-lg font-bold">
                <Link
                  to="/guides/$slug"
                  params={{ slug: 'dumpster-size-guide' }}
                  className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                >
                  Dumpster size guide
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted">
                Match project scope to 10–40 yard roll-off containers.
              </p>
            </article>
            <article className="card group relative p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
              <p className="eyebrow text-muted">Materials</p>
              <h3 className="mt-2 text-lg font-bold">
                <Link
                  to="/guides/$slug"
                  params={{ slug: 'what-can-go-in-a-dumpster' }}
                  className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                >
                  What can go in a dumpster
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted">
                Allowed materials plus rules for mattresses, TVs, tires &amp; yard waste.
              </p>
            </article>
            <article className="card group relative p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
              <p className="eyebrow text-muted">Local</p>
              <h3 className="mt-2 text-lg font-bold">
                <Link
                  to="/guides/$slug"
                  params={{ slug: 'dumpster-permits-overview' }}
                  className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                >
                  Permit overview
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted">
                When you need a street permit and typical $20–$150 municipal fees.
              </p>
            </article>
          </div>

          <div className="mt-10 border-t-2 border-charcoal-200 pt-8">
            <p className="eyebrow text-brand-600">Project sizing &amp; weight math</p>
            <h3 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Renovation, roofing, concrete &amp; cleanout guides
            </h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <article className="card group relative p-5 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                <p className="eyebrow text-muted">Roofing</p>
                <h4 className="mt-1.5 text-base font-bold">
                  <Link
                    to="/guides/$slug"
                    params={{ slug: 'roof-tear-off-dumpster-size' }}
                    className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                  >
                    Roof tear-off dumpster size guide
                  </Link>
                </h4>
                <p className="mt-1.5 text-sm text-muted">
                  Shingle weight per square &amp; bundle, plus 10-yd vs. 20-yd tonnage caps.
                </p>
              </article>
              <article className="card group relative p-5 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                <p className="eyebrow text-muted">Deck demo</p>
                <h4 className="mt-1.5 text-base font-bold">
                  <Link
                    to="/guides/$slug"
                    params={{ slug: 'deck-demolition-dumpster-cost' }}
                    className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                  >
                    Deck demolition dumpster cost
                  </Link>
                </h4>
                <p className="mt-1.5 text-sm text-muted">
                  Pressure-treated lumber weight, footing rules &amp; 10/15/20-yard sizing.
                </p>
              </article>
              <article className="card group relative p-5 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                <p className="eyebrow text-muted">Concrete</p>
                <h4 className="mt-1.5 text-base font-bold">
                  <Link
                    to="/guides/$slug"
                    params={{ slug: 'concrete-driveway-removal-dumpster-guide' }}
                    className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                  >
                    Concrete driveway removal guide
                  </Link>
                </h4>
                <p className="mt-1.5 text-sm text-muted">
                  10-yard heavy-debris lowboy rules, slab tonnage math &amp; clean-load savings.
                </p>
              </article>
              <article className="card group relative p-5 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                <p className="eyebrow text-muted">Estate cleanout</p>
                <h4 className="mt-1.5 text-base font-bold">
                  <Link
                    to="/guides/$slug"
                    params={{ slug: 'estate-cleanout-dumpster-vs-junk-removal' }}
                    className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                  >
                    Estate cleanout: dumpster vs. junk crew
                  </Link>
                </h4>
                <p className="mt-1.5 text-sm text-muted">
                  Whole-house cleanout size math &amp; multi-day rental vs. junk hauling costs.
                </p>
              </article>
              <article className="card group relative p-5 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                <p className="eyebrow text-muted">Kitchen remodel</p>
                <h4 className="mt-1.5 text-base font-bold">
                  <Link
                    to="/guides/$slug"
                    params={{ slug: 'kitchen-remodel-dumpster-size' }}
                    className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                  >
                    Kitchen remodel dumpster size
                  </Link>
                </h4>
                <p className="mt-1.5 text-sm text-muted">
                  Cabinets, granite countertops, drywall &amp; tile debris math by kitchen size.
                </p>
              </article>
              <article className="card group relative flex flex-col justify-between bg-charcoal-900 p-5 text-white hover:bg-charcoal-800 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-400">
                <div>
                  <p className="eyebrow text-brand-400">Complete library</p>
                  <h4 className="mt-1.5 text-base font-bold text-white">
                    <Link
                      to="/guides"
                      className="text-white no-underline after:absolute after:inset-0 group-hover:text-brand-400 hover:text-brand-400 focus-visible:outline-none"
                    >
                      Browse all dumpster rental guides
                    </Link>
                  </h4>
                  <p className="mt-1.5 text-sm text-charcoal-300">
                    Sizing &amp; weight math, prohibited-item rules, municipal permits &amp;
                    side-by-side comparisons.
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="mt-4 block font-mono text-xs font-semibold uppercase tracking-widest text-brand-400"
                >
                  View all guides →
                </span>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page py-16 pb-24 sm:pb-16">
        <div className="max-w-3xl">
          <p className="eyebrow text-brand-600">FAQ</p>
          <h2 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
            Dumpster rental questions, answered
          </h2>
          <div className="mt-8 divide-y-2 divide-charcoal-900 border-2 border-charcoal-900 bg-white shadow-[4px_4px_0_0_#121417]">
            {HOME_FAQS.map((f) => (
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

      <MobileMonetizationBar context="home" />
    </>
  );
}
