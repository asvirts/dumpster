import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { LeadForm } from '../../components/LeadForm';
import {
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { VerifiedBadgeEmbed } from '../../components/VerifiedBadgeEmbed';
import { getProjectCategoriesForMaterials } from '../../lib/angi-links';
import { MATERIALS, SIZE_GUIDE } from '../../lib/constants';
import { formatCurrency, formatDate } from '../../lib/geo';
import { getOperatorContact, getVisibleOperatorSpecRows } from '../../lib/operator-contact';
import {
  breadcrumbJsonLd,
  operatorJsonLd,
  operatorPageDescription,
  operatorPageTitle,
  pageSeoHead,
} from '../../lib/seo';
import { serviceSlugForMaterial } from '../../lib/services';
import { getSizeSpecBySlug, sizeSlugForYards } from '../../lib/sizes';
import { safeJsonLdStringify } from '../../lib/urls';
import { getOperatorData } from '../../server/public';
import { Route as RootRoute } from '../__root';

type OperatorSearch = {
  zip?: string;
  size?: string;
  material?: string;
};

function DirectPhoneIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export const Route = createFileRoute('/_public/operator/$slug')({
  validateSearch: (search: Record<string, unknown>): OperatorSearch => ({
    zip: typeof search.zip === 'string' ? search.zip : undefined,
    size: typeof search.size === 'string' ? search.size : undefined,
    material: typeof search.material === 'string' ? search.material : undefined,
  }),
  loader: async ({ params }) => {
    const data = await getOperatorData({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { op, areaAverage, sizes, otherOperators, primaryCity } = loaderData;
    const hqCity = op.hqCity ?? primaryCity?.name ?? null;
    const hqState = op.hqState ?? primaryCity?.state ?? null;
    const title = operatorPageTitle({
      name: op.name,
      hqCity,
      hqState,
      minPrice: op.pricingMin,
    });
    const description = operatorPageDescription({
      name: op.name,
      hqCity,
      hqState,
      pricingMin: op.pricingMin,
      pricingMax: op.pricingMax,
      areaAverage,
      sizes,
      otherOperatorCount: otherOperators.length,
      sameDayCapable: op.sameDayCapable,
      drivewaySuitable: op.drivewaySuitable,
      description: op.description,
    });
    return pageSeoHead({
      path: `/operator/${op.slug}`,
      title,
      description,
    });
  },
  component: OperatorPage,
});

function OperatorPage() {
  const {
    op,
    hasPublishedPrice,
    takesQuotes,
    areaAverage,
    sizes,
    materials,
    cities,
    primaryCity,
    otherOperators,
  } = Route.useLoaderData();
  const search = Route.useSearch();
  const { siteUrl } = RootRoute.useLoaderData();

  const contact = getOperatorContact(op);
  const specRows = getVisibleOperatorSpecRows(op);
  const hasMissingWeightSpecs = op.includedTonnage == null || op.overageRate == null;
  const licenseNotes = op.licenseNotes?.trim() || null;

  const priceLabel = hasPublishedPrice
    ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
    : 'Call for quote';

  const jsonLdItems = [
    operatorJsonLd({
      name: op.name,
      pricingMin: op.pricingMin,
      pricingMax: op.pricingMax,
      areaServed: cities.map((c) => c.label),
      description: op.description,
      phone: op.phone,
      website: op.website,
      hqCity: op.hqCity,
      hqState: op.hqState,
      slug: op.slug,
      siteUrl,
    }),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      ...(primaryCity
        ? [
            {
              name: primaryCity.stateName,
              url: `${siteUrl}/dumpster-rental/${primaryCity.stateSlug}`,
            },
            {
              name: primaryCity.name,
              url: `${siteUrl}/dumpster-rental/${primaryCity.stateSlug}/${primaryCity.slug}`,
            },
          ]
        : []),
      { name: op.name, url: `${siteUrl}/operator/${op.slug}` },
    ]),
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

      <div className="border-b-2 border-charcoal-900 bg-charcoal-900 py-10 text-white">
        <div className="container-page">
          <nav
            aria-label="Breadcrumb"
            className="font-mono text-xs uppercase tracking-widest text-charcoal-400"
          >
            <Link to="/" className="text-charcoal-400 no-underline hover:text-brand-400">
              Home
            </Link>
            {primaryCity && (
              <>
                <span className="mx-2 text-charcoal-600">/</span>
                <Link
                  to="/dumpster-rental/$state"
                  params={{ state: primaryCity.stateSlug }}
                  className="text-charcoal-400 no-underline hover:text-brand-400"
                >
                  {primaryCity.stateName}
                </Link>
                <span className="mx-2 text-charcoal-600">/</span>
                <Link
                  to="/dumpster-rental/$state/$city"
                  params={{ state: primaryCity.stateSlug, city: primaryCity.slug }}
                  className="text-charcoal-400 no-underline hover:text-brand-400"
                >
                  {primaryCity.name}
                </Link>
              </>
            )}
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">{op.name}</span>
          </nav>
          <div className="mt-5 flex flex-wrap items-start justify-between gap-6">
            <div>
              <h1 className="font-display text-3xl uppercase tracking-tight sm:text-5xl">
                {op.name}
              </h1>
              <p className="mt-3 font-mono text-xs uppercase tracking-widest text-charcoal-300">
                {[op.hqCity, op.hqState].filter(Boolean).join(', ') || 'United States'}
              </p>
              <div className="mt-4">
                <VerifiedBadge
                  lastVerifiedAt={op.verificationStatus === 'verified' ? op.lastVerifiedAt : null}
                  isBroker={op.isBroker}
                  isDemo={op.isDemo}
                />
              </div>
              {op.updatedAt && (
                <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                  Data updated {formatDate(op.updatedAt)}
                </p>
              )}
            </div>
            <div className="border-2 border-charcoal-600 bg-charcoal-800 p-4 text-right">
              <p className="font-mono text-2xl font-bold text-brand-400">{priceLabel}</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-charcoal-400">
                {hasPublishedPrice
                  ? 'Published price · confirm all-in quote'
                  : 'Prices not published by company'}
              </p>
              {!hasPublishedPrice && areaAverage && primaryCity && (
                <p className="mt-2 font-mono text-[11px] text-charcoal-300">
                  {primaryCity.name} area average: {formatCurrency(areaAverage.avgMin)}–
                  {formatCurrency(areaAverage.avgMax)} ({areaAverage.companies} local)
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {contact.phone && (
              <a href={contact.phone.href} className="btn-primary">
                <DirectPhoneIcon />
                <span>Call {contact.phone.display}</span>
              </a>
            )}
            {contact.website && (
              <a
                href={contact.website.href}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className={contact.phone ? 'btn-outline-light' : 'btn-primary'}
              >
                Visit Website ({contact.website.label})
                <span className="sr-only"> — {op.name}</span>{' '}
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {!contact.phone && !contact.website && (
              <a href="#quotes" className="btn-primary">
                Compare Local Quotes
              </a>
            )}
            {primaryCity && (
              <Link
                to="/dumpster-rental/$state/$city"
                params={{ state: primaryCity.stateSlug, city: primaryCity.slug }}
                className="btn-outline-light"
              >
                All {primaryCity.name} haulers
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="container-page grid gap-10 py-10 pb-24 sm:pb-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-10">
          {op.description && (
            <section>
              <p className="eyebrow text-brand-600">About</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Meet the operator
              </h2>
              <p className="mt-3 leading-relaxed text-charcoal-700">{op.description}</p>
            </section>
          )}

          {sizes.length > 0 && (
            <section>
              <p className="eyebrow text-brand-600">Fleet</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Sizes offered
              </h2>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                {sizes.map((s) => {
                  const sizeSlug = sizeSlugForYards(s);
                  const sizeSpec = sizeSlug ? getSizeSpecBySlug(sizeSlug) : null;
                  return (
                    <li key={s} className="card flex flex-col justify-between p-4">
                      <div className="flex items-start gap-4">
                        <p className="font-display text-4xl text-brand-500">
                          {s}
                          <span className="font-mono text-sm font-semibold uppercase text-muted">
                            yd
                          </span>
                        </p>
                        <div className="min-w-0 pt-0.5">
                          <p className="text-sm font-medium text-charcoal-800">
                            {SIZE_GUIDE[s] ?? 'Roll-off dumpster'}
                          </p>
                          {sizeSpec && (
                            <p className="mt-1 font-mono text-[11px] text-muted">
                              {sizeSpec.dimensions} · {sizeSpec.weightAllowance}
                            </p>
                          )}
                        </div>
                      </div>
                      {sizeSlug && (
                        <p className="mt-3 border-t border-border pt-2 font-mono text-[11px] font-semibold uppercase tracking-wider">
                          <Link
                            to="/sizes/$slug"
                            params={{ slug: sizeSlug }}
                            className="text-brand-600 no-underline hover:underline"
                          >
                            {s}-yard dimensions &amp; weight guide →
                          </Link>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {materials.length > 0 && (
            <section>
              <p className="eyebrow text-brand-600">Accepted loads</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Materials accepted
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {materials.map((id) => {
                  const label = MATERIALS.find((m) => m.id === id)?.label ?? id;
                  const slug = serviceSlugForMaterial(id);
                  return (
                    <li key={id}>
                      {slug ? (
                        <Link
                          to="/services/$slug"
                          params={{ slug }}
                          className="chip border-2 border-charcoal-900 bg-white px-3 py-1.5 text-charcoal-800 no-underline transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
                        >
                          {label} →
                        </Link>
                      ) : (
                        <span className="chip border-2 border-charcoal-900 bg-white px-3 py-1.5 text-charcoal-800">
                          {label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section>
            <p className="eyebrow text-brand-600">Spec sheet</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Contact, pricing &amp; placement
            </h2>
            <dl className="mt-5 divide-y-2 divide-charcoal-100 border-2 border-charcoal-900 bg-white shadow-[4px_4px_0_0_#121417]">
              {contact.phone && (
                <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                    Direct phone
                  </dt>
                  <dd className="font-mono text-sm font-semibold text-ink">
                    <a
                      href={contact.phone.href}
                      className="text-brand-600 underline decoration-2 underline-offset-2 hover:text-brand-700"
                    >
                      {contact.phone.display}
                    </a>
                  </dd>
                </div>
              )}
              {contact.website && (
                <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                    Official website
                  </dt>
                  <dd className="text-sm font-semibold text-ink">
                    <a
                      href={contact.website.href}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      className="break-all text-brand-600 underline decoration-2 underline-offset-2 hover:text-brand-700"
                    >
                      {contact.website.label}
                      <span className="sr-only"> ({op.name} official website)</span>{' '}
                      <span aria-hidden="true">↗</span>
                    </a>
                  </dd>
                </div>
              )}
              {specRows.map((row) => (
                <div key={row.key} className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                    {row.label}
                  </dt>
                  <dd
                    className={
                      row.mono
                        ? 'font-mono text-sm font-semibold text-ink'
                        : 'text-sm text-charcoal-800'
                    }
                  >
                    <span className={row.detail ? 'font-mono font-semibold text-ink' : undefined}>
                      {row.value}
                    </span>
                    {row.detail && <span className="mt-1 block text-muted">{row.detail}</span>}
                  </dd>
                </div>
              ))}
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Verification
                </dt>
                <dd className="text-sm text-charcoal-800">
                  <span className="font-mono font-semibold uppercase text-ink">
                    {op.verificationStatus}
                  </span>
                  {op.lastVerifiedAt && (
                    <span className="text-muted">
                      {' '}
                      · Last verified {formatDate(op.lastVerifiedAt)}
                    </span>
                  )}
                  {op.insuranceVerified && (
                    <span className="text-muted"> · Insurance signals reviewed</span>
                  )}
                  {licenseNotes && (
                    <span className="mt-1 block text-muted">License notes: {licenseNotes}</span>
                  )}
                </dd>
              </div>
              {op.updatedAt && (
                <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                    Last updated
                  </dt>
                  <dd className="font-mono text-sm font-semibold text-ink">
                    {formatDate(op.updatedAt)}
                  </dd>
                </div>
              )}
            </dl>

            {hasMissingWeightSpecs && (
              <div className="mt-4 border-2 border-charcoal-200 bg-surface p-4 text-sm text-charcoal-700">
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-ink">
                  Typical roll-off sizing &amp; weight reference
                </p>
                <p className="mt-1.5 leading-relaxed">
                  {op.name} does not publish fixed weight allowances online. Most US local haulers
                  include roughly <strong>1–2 tons</strong> with 10-yard bins,{' '}
                  <strong>2–3 tons</strong> with 15–20 yard roll-offs, and{' '}
                  <strong>3–5 tons</strong> with 30–40 yard boxes, with excess landfill tonnage
                  typically billed at <strong>$40–$100/ton</strong>. Confirm exact included tonnage,
                  rental days, and delivery fees when calling directly.
                </p>
                <p className="mt-2 font-mono text-xs">
                  <Link to="/sizes" hash="size-calculator" className="font-semibold text-brand-600">
                    Estimate container size &amp; debris weight →
                  </Link>
                </p>
              </div>
            )}
          </section>

          {takesQuotes && primaryCity && (
            <LeadForm
              key={op.id}
              city={{ id: primaryCity.id, name: primaryCity.name, state: primaryCity.state }}
              operator={{ slug: op.slug, name: op.name }}
              defaultZip={search.zip}
              defaultSize={search.size}
              defaultMaterial={search.material}
            />
          )}

          {cities.length > 0 && (
            <section>
              <p className="eyebrow text-brand-600">Coverage</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Service areas
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {cities.map((c) => (
                  <li key={`${c.stateSlug}-${c.slug}`}>
                    <Link
                      to="/dumpster-rental/$state/$city"
                      params={{ state: c.stateSlug, city: c.slug }}
                      className="chip bg-charcoal-100 px-3 py-1.5 text-charcoal-700 no-underline hover:bg-brand-50 hover:text-brand-700"
                    >
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {otherOperators.length > 0 && primaryCity && (
            <section>
              <p className="eyebrow text-brand-600">Compare local options</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Other operators in {primaryCity.name}
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {otherOperators.map((other) => (
                  <li key={other.slug} className="card p-4">
                    <Link
                      to="/operator/$slug"
                      params={{ slug: other.slug }}
                      className="font-bold text-ink no-underline hover:text-brand-600"
                    >
                      {other.name}
                    </Link>
                    <p className="mt-1 font-mono text-xs text-muted">
                      {other.price ?? 'Call for quote'}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <VerifiedBadgeEmbed
            operatorName={op.name}
            operatorUrl={`${siteUrl}/operator/${op.slug}`}
          />
          <ProjectProsBox
            context="operator"
            categories={getProjectCategoriesForMaterials(materials, 4)}
            city={primaryCity?.name ?? op.hqCity ?? undefined}
            state={primaryCity?.state ?? op.hqState ?? undefined}
            citySlug={primaryCity?.slug}
            stateSlug={primaryCity?.stateSlug}
            size={search.size}
            slug={op.slug}
          />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          {(contact.phone || contact.website) && (
            <section className="card overflow-hidden p-0" aria-label={`Direct contact for ${op.name}`}>
              <div className="hazard-bar" aria-hidden="true" />
              <div className="space-y-3 p-5">
                <div>
                  <p className="eyebrow text-brand-600">Direct hauler contact</p>
                  <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
                    Contact {op.name}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Call or visit {op.name} directly to confirm container sizes, tonnage limits, and
                    delivery availability.
                  </p>
                </div>
                {contact.phone && (
                  <a href={contact.phone.href} className="btn-primary w-full justify-center">
                    <DirectPhoneIcon />
                    <span>Call {contact.phone.display}</span>
                  </a>
                )}
                {contact.website && (
                  <a
                    href={contact.website.href}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className={
                      contact.phone
                        ? 'btn-secondary w-full justify-center text-xs'
                        : 'btn-primary w-full justify-center text-xs'
                    }
                  >
                    Visit {contact.website.label}
                    <span className="sr-only"> ({op.name} website)</span>{' '}
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            </section>
          )}

          <PartnerQuoteBox
            context="operator"
            operatorName={op.name}
            slug={op.slug}
            city={primaryCity?.name ?? op.hqCity ?? undefined}
            state={primaryCity?.state ?? op.hqState ?? undefined}
            citySlug={primaryCity?.slug}
            stateSlug={primaryCity?.stateSlug}
            zip={search.zip}
            size={search.size}
          />

          <div className="card p-5">
            <div
              className="hazard-bar -mx-5 -mt-5 mb-4 w-[calc(100%+2.5rem)]"
              aria-hidden="true"
            />
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-ink">
              Tips before you book
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm text-charcoal-700 marker:text-brand-500">
              <li>Confirm all-in price (delivery, rental days, tonnage, overage).</li>
              <li>Ask about permit responsibility for street placement.</li>
              <li>Share driveway width and surface type for residential drops.</li>
            </ul>
            <p className="mt-4 font-mono text-xs uppercase tracking-widest">
              <Link to="/sizes" hash="size-calculator">
                Size calculator
              </Link>
              {' · '}
              <Link to="/guides/$slug" params={{ slug: 'dumpster-permits-overview' }}>
                Permits
              </Link>
            </p>
          </div>
        </aside>
      </div>

      {contact.phone || contact.website ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-charcoal-900 bg-charcoal-900 p-3 sm:hidden">
          <div className="flex gap-2">
            {contact.phone && (
              <a
                href={contact.phone.href}
                className="btn-primary flex-1 justify-center text-center text-xs"
              >
                <DirectPhoneIcon />
                <span>Call {contact.phone.display}</span>
              </a>
            )}
            {contact.website ? (
              <a
                href={contact.website.href}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className={
                  contact.phone
                    ? 'btn-secondary flex-1 bg-white text-center text-xs'
                    : 'btn-primary flex-1 text-center text-xs'
                }
              >
                Website<span className="sr-only"> for {op.name}</span>{' '}
                <span aria-hidden="true">↗</span>
              </a>
            ) : (
              <a
                href="#quotes"
                className="btn-secondary flex-1 bg-white text-center text-xs"
              >
                Compare Quotes
              </a>
            )}
          </div>
        </div>
      ) : (
        <MobileMonetizationBar
          context="operator"
          hasQuoteForm={takesQuotes && !!primaryCity}
          city={primaryCity?.name ?? op.hqCity ?? undefined}
          state={primaryCity?.state ?? op.hqState ?? undefined}
          citySlug={primaryCity?.slug}
          stateSlug={primaryCity?.stateSlug}
          size={search.size}
          slug={op.slug}
        />
      )}
    </>
  );
}
