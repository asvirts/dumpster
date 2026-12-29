import { createFileRoute, Link } from '@tanstack/react-router';
import { DiyHaulingGearBox } from '../../components/DiyHaulingGearBox';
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
import { getAllServiceSpecs } from '../../lib/services';
import { safeJsonLdStringify } from '../../lib/urls';
import { Route as RootRoute } from '../__root';

const TITLE = 'Dumpster Rental Services: Residential, Commercial & Debris';
const DESCRIPTION =
  'Compare specialized roll-off dumpster rentals for construction, residential cleanouts, commercial sites, concrete, roofing, yard waste & same-day delivery.';

const HUB_FAQS = [
  {
    question: 'Does debris type change which dumpster rental I should book?',
    answer:
      'Yes. Light bulky household or construction debris prioritizes cubic-yard volume (15–40 yards), whereas dense materials like concrete, brick, dirt, and multi-layer roofing shingles require smaller heavy-debris containers (10–20 yards) or clean-load pricing so you stay under DOT highway weight limits.',
  },
  {
    question: 'Can I book same-day dumpster rental through local operators?',
    answer:
      'Yes. Many local operators offer same-day driveway delivery when you call before 10:00 AM local time, avoiding national broker relay delays.',
  },
  {
    question: 'Are commercial and residential dumpster rentals priced differently?',
    answer:
      'Temporary residential roll-offs (10–20 yd) typically use 7-to-14-day all-in flat rates ($250–$575). Ongoing commercial waste uses 2–8 yd front-load bins billed monthly ($80–$350/mo), while commercial build-outs use 20–40 yd roll-offs with swap schedules.',
  },
];

export const Route = createFileRoute('/_public/services/')({
  loader: () => ({ services: getAllServiceSpecs() }),
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: () =>
    pageSeoHead({
      path: '/services',
      title: TITLE,
      description: DESCRIPTION,
    }),
  component: ServicesIndexPage,
});

function ServicesIndexPage() {
  const { services } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();

  const jsonLdItems = [
    itemListJsonLd(
      services.map((s) => ({
        name: s.name,
        url: `${siteUrl}/services/${s.slug}`,
      })),
      'Dumpster rental services by project and debris type',
    ),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Services', url: `${siteUrl}/services` },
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
            <span className="text-brand-400">Services</span>
          </nav>
          <p className="eyebrow mt-6 text-brand-400">Match the box to the job</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Dumpster rental <span className="text-brand-500">services</span> by project
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Compare container recommendations, weight caps, and local operators for
            residential cleanouts, construction sites, concrete, roofing, yard waste, commercial
            bins, and same-day drops.
          </p>
          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm />
          </div>
          <HeroQuoteCta context="service_hub" label="Compare Free Dumpster Quotes" />
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        <section>
          <p className="eyebrow text-brand-600">Browse by project or debris</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
            Specialized dumpster rental hubs
          </h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((s) => (
              <li key={s.slug}>
                <article className="card group relative flex h-full flex-col justify-between p-5 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                  <div>
                    <p className="eyebrow text-brand-600">{s.eyebrow}</p>
                    <h3 className="mt-2 text-lg font-bold text-ink">
                      <Link
                        to="/services/$slug"
                        params={{ slug: s.slug }}
                        className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                      >
                        {s.name}
                      </Link>
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-charcoal-700">{s.tagline}</p>
                  </div>
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="font-mono text-xs font-bold text-ink">{s.typicalPriceRange}</p>
                    <span
                      aria-hidden="true"
                      className="mt-2 block font-mono text-xs font-semibold uppercase tracking-widest text-brand-600 group-hover:text-brand-700"
                    >
                      Specs, haulers &amp; FAQ →
                    </span>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>

        <PartnerQuoteBox context="service" />

        <ProjectProsBox
          context="service_hub"
          categories={getDefaultProjectCategories(4)}
          heading="Need a contractor for your project too?"
        />

        <DiyHaulingGearBox context="service_hub" />

        <section className="card p-6">
          <p className="eyebrow text-brand-600">FAQ</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Project &amp; debris questions, answered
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

      <MobileMonetizationBar context="service_hub" />
    </>
  );
}
