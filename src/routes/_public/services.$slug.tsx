import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { DiyHaulingGearBox } from '../../components/DiyHaulingGearBox';
import {
  HeroQuoteCta,
  JunkRemovalCallout,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { SearchForm } from '../../components/SearchForm';
import { getProjectCategoriesForService } from '../../lib/angi-links';
import { getOperatorContact } from '../../lib/operator-contact';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  pageSeoHead,
} from '../../lib/seo';
import { getAllServiceSpecs } from '../../lib/services';
import { getSizeSpecBySlug, type DumpsterSizeSpec } from '../../lib/sizes';
import { safeJsonLdStringify } from '../../lib/urls';
import { getServicePageData } from '../../server/public';
import { Route as RootRoute } from '../__root';

export const Route = createFileRoute('/_public/services/$slug')({
  loader: async ({ params }) => {
    const data = await getServicePageData({ data: { slug: params.slug } });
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
      path: `/services/${spec.slug}`,
      title: spec.seoTitle,
      description: spec.seoDescription,
    });
  },
  component: ServiceDetailPage,
});

function ServiceDetailPage() {
  const { spec, matchingOperatorCount, featuredOperators, cities } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();

  const url = `${siteUrl}/services/${spec.slug}`;
  const recommendedSizes = spec.recommendedSizeSlugs
    .map((slug) => getSizeSpecBySlug(slug))
    .filter((s): s is DumpsterSizeSpec => Boolean(s));
  const otherServices = getAllServiceSpecs().filter((s) => s.slug !== spec.slug);
  const showJunkCallout =
    spec.slug === 'residential-dumpster-rental' ||
    spec.slug === 'small-dumpster-rental' ||
    spec.slug === 'same-day-dumpster-rental';

  const jsonLdItems = [
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Services', url: `${siteUrl}/services` },
      { name: spec.name, url },
    ]),
    faqJsonLd(spec.faqs),
  ];

  const coverageText =
    matchingOperatorCount > 0
      ? `${matchingOperatorCount} local operator${matchingOperatorCount === 1 ? '' : 's'} nationwide match ${spec.shortLabel.toLowerCase()} specs`
      : 'Compare local operators by city or ZIP';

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
            <Link to="/services" className="text-charcoal-400 no-underline hover:text-brand-400">
              Services
            </Link>
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">{spec.shortLabel}</span>
          </nav>

          <p className="eyebrow mt-6 text-brand-400">{spec.eyebrow}</p>
          <h1 className="mt-3 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            {spec.name}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-charcoal-200">
            {spec.directAnswer}
          </p>

          <div className="mt-7 max-w-xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm />
          </div>
          <HeroQuoteCta
            context="service"
            label={`Compare Partner ${spec.shortLabel} Quotes`}
            slug={spec.slug}
          />
          <p className="mt-4 font-mono text-xs uppercase tracking-widest text-charcoal-400">
            {coverageText} · direct hauler contacts
          </p>
        </div>
      </div>

      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        {/* Key spec cards */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
              Typical 2027 price
            </p>
            <p className="mt-2 font-mono text-lg font-bold text-brand-600">
              {spec.typicalPriceRange}
            </p>
          </div>
          <div className="card p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
              Weight allowance
            </p>
            <p className="mt-2 text-sm font-bold text-ink">{spec.weightGuidance}</p>
          </div>
          <div className="card p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
              Typical delivery lead time
            </p>
            <p className="mt-2 text-sm font-bold text-ink">{spec.leadTime}</p>
          </div>
        </section>

        {/* Recommended sizes */}
        <section>
          <p className="eyebrow text-brand-600">Recommended containers</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Best dumpster sizes for {spec.shortLabel.toLowerCase()}
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recommendedSizes.map((s) => (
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
                        yd
                      </span>
                    </p>
                    <p className="font-mono text-xs font-bold text-ink">{s.typicalPriceRange}</p>
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-muted">{s.dimensions}</p>
                  <p className="mt-2 text-sm text-charcoal-700">{s.tagline}</p>
                  <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
                    {s.yards}-yard specs →
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Best for + Watch out for */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <p className="eyebrow text-brand-600">Common uses</p>
            <h2 className="mt-2 font-display text-2xl uppercase tracking-tight text-ink">
              When to book {spec.shortLabel.toLowerCase()} service
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-charcoal-700 marker:text-brand-500">
              {spec.bestFor.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="border-2 border-charcoal-900 bg-hazard shadow-[4px_4px_0_0_#121417]">
            <div className="hazard-bar" aria-hidden="true" />
            <div className="p-6">
              <p className="eyebrow text-charcoal-900">Before you book</p>
              <h2 className="mt-2 font-display text-2xl uppercase tracking-tight text-charcoal-900">
                Rules &amp; cost traps to watch for
              </h2>
              <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm font-medium leading-relaxed text-charcoal-900">
                {spec.watchOutFor.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Verified matching operators */}
        {featuredOperators.length > 0 && (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-brand-600">Directory snapshot</p>
                <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                  Local operators for {spec.shortLabel.toLowerCase()}
                </h2>
              </div>
              <Link
                to="/search"
                search={spec.searchParams}
                rel="nofollow"
                className="btn-secondary text-xs"
              >
                Filter all {matchingOperatorCount} matching operators →
              </Link>
            </div>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {featuredOperators.map((op) => {
                const contact = getOperatorContact(op);
                return (
                  <li key={op.id} className="card flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-ink">
                            <Link
                              to="/operator/$slug"
                              params={{ slug: op.slug }}
                              className="text-ink no-underline hover:text-brand-600"
                            >
                              {op.name}
                            </Link>
                          </h3>
                          {op.hq && (
                            <p className="mt-1 font-mono text-xs uppercase tracking-wider text-muted">
                              {op.hq}
                            </p>
                          )}
                        </div>
                        {op.price && (
                          <p className="font-mono text-sm font-bold text-brand-600">{op.price}</p>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {op.sizes.length > 0 && (
                          <span className="chip bg-charcoal-100 text-charcoal-800">
                            {op.sizes.join(', ')} yd
                          </span>
                        )}
                        {op.sameDayCapable && (
                          <span className="chip bg-brand-100 text-brand-800">Same-day</span>
                        )}
                        {op.drivewaySuitable && (
                          <span className="chip bg-charcoal-100 text-charcoal-800">
                            Driveway-safe
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                      {contact.phone && (
                        <a href={contact.phone.href} className="btn-primary py-1.5 text-xs">
                          Call {contact.phone.display}
                          <span className="sr-only"> ({op.name})</span>
                        </a>
                      )}
                      {contact.website && (
                        <a
                          href={contact.website.href}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          className="btn-secondary py-1.5 text-xs"
                        >
                          Website<span className="sr-only"> for {op.name}</span>{' '}
                          <span aria-hidden="true">↗</span>
                        </a>
                      )}
                      <Link
                        to="/operator/$slug"
                        params={{ slug: op.slug }}
                        className={
                          contact.phone
                            ? 'btn-secondary py-1.5 text-xs'
                            : 'btn-primary py-1.5 text-xs'
                        }
                      >
                        View Profile<span className="sr-only"> for {op.name}</span>
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <PartnerQuoteBox context="service" slug={spec.slug} />

        {showJunkCallout && <JunkRemovalCallout context="service" slug={spec.slug} />}

        <ProjectProsBox
          context="service"
          categories={getProjectCategoriesForService(spec.slug)}
          slug={spec.slug}
          heading={`Hiring a pro for your ${spec.shortLabel.toLowerCase()} project?`}
        />

        <DiyHaulingGearBox
          context="service"
          hint={spec.slug}
          slug={spec.slug}
          heading={`DIY gear for ${spec.shortLabel.toLowerCase()} loading & teardown`}
        />

        {/* Rent by city */}
        {cities.length > 0 && (
          <section>
            <p className="eyebrow text-brand-600">Local availability</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Compare {spec.shortLabel.toLowerCase()} dumpster quotes by city
            </h2>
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
            {spec.name} FAQ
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

        {/* Related guides & sibling services */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <p className="eyebrow text-brand-600">Read next</p>
            <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
              Related guides &amp; calculators
            </h2>
            <ul className="mt-4 space-y-2 text-sm font-medium">
              <li>
                <Link to="/calculators/cubic-yard-calculator">
                  Cubic yard calculator (L × W × H) →
                </Link>
              </li>
              <li>
                <Link to="/calculators/dumpster-weight-calculator">
                  Dumpster &amp; shingle weight calculator →
                </Link>
              </li>
              {spec.relatedGuideSlugs.map((g) => (
                <li key={g.slug}>
                  <Link to="/guides/$slug" params={{ slug: g.slug }}>
                    {g.label} →
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6">
            <p className="eyebrow text-brand-600">Other project types</p>
            <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
              More dumpster services
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
              {otherServices.map((s) => (
                <li key={s.slug}>
                  <Link
                    to="/services/$slug"
                    params={{ slug: s.slug }}
                    className="inline-block border-2 border-charcoal-200 bg-white px-3 py-1.5 text-ink no-underline hover:border-charcoal-900 hover:bg-brand-50"
                  >
                    {s.shortLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <MobileMonetizationBar context="service" slug={spec.slug} />
    </>
  );
}
