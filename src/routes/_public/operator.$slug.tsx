import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { ClaimListing } from '../../components/ClaimListing';
import { QuoteForm } from '../../components/QuoteForm';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { MATERIALS, SIZE_GUIDE } from '../../lib/constants';
import { formatCurrency, formatDate, formatPhone } from '../../lib/geo';
import { breadcrumbJsonLd, operatorJsonLd, pageTitle } from '../../lib/seo';
import { safeJsonLdStringify } from '../../lib/urls';
import { withUtm } from '../../lib/utm';
import { getOperatorData } from '../../server/public';
import { Route as RootRoute } from '../__root';

type OperatorSearch = {
  zip?: string;
  size?: string;
  material?: string;
};

export const Route = createFileRoute('/_public/operator/$slug')({
  validateSearch: (search: Record<string, unknown>): OperatorSearch => ({
    zip: typeof search.zip === 'string' ? search.zip : undefined,
    size: typeof search.size === 'string' ? search.size : undefined,
    material: typeof search.material === 'string' ? search.material : undefined,
  }),
  loader: async ({ params }) => {
    const op = await getOperatorData({ data: { slug: params.slug } });
    if (!op) throw notFound();
    return op;
  },
  head: ({ loaderData: op }) => {
    if (!op) return {};
    const locationLabel = op.hqCity && op.hqState ? ` in ${op.hqCity}, ${op.hqState}` : '';
    const title = pageTitle([op.name, `Dumpster Rental${locationLabel}`]);
    const description =
      op.description?.slice(0, 155) ||
      `${op.name} — verified dumpster rental${op.hqCity ? ` in ${op.hqCity}, ${op.hqState}` : ''}.`;
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
      ],
    };
  },
  component: OperatorPage,
});

function OperatorPage() {
  const op = Route.useLoaderData();
  const search = Route.useSearch();
  const { siteUrl, turnstileSiteKey } = RootRoute.useLoaderData();

  const priceLabel =
    op.pricingMin != null && op.pricingMax != null
      ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
      : 'Request quote for pricing';

  const sizes = op.sizes.map((s) => s.yards).sort((a, b) => a - b);
  const materials = op.materials.map((m) => m.material);
  const cities = [
    ...new Set(
      op.serviceAreas
        .map((a) => (a.city ? `${a.city.name}, ${a.city.state}` : null))
        .filter((v): v is string => Boolean(v)),
    ),
  ];
  const websiteUrl = withUtm(op.website);

  const jsonLdItems = [
    operatorJsonLd({
      name: op.name,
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
      { name: 'Search', url: `${siteUrl}/search` },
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
            <span className="mx-2 text-charcoal-600">/</span>
            <Link to="/search" className="text-charcoal-400 no-underline hover:text-brand-400">
              Search
            </Link>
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
                Typical range · confirm all-in quote
              </p>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            {op.phone && (
              <a href={`tel:${op.phone}`} className="btn-primary">
                Call {formatPhone(op.phone)}
              </a>
            )}
            {websiteUrl && (
              <a
                href={websiteUrl}
                className="btn-outline-light"
                rel="noopener noreferrer"
                target="_blank"
              >
                Website
              </a>
            )}
            <a href="#quote" className="btn-outline-light">
              Get a free quote
            </a>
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

          <section>
            <p className="eyebrow text-brand-600">Fleet</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Sizes offered
            </h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {sizes.map((s) => (
                <li key={s} className="card flex items-start gap-4 p-4">
                  <p className="font-display text-4xl text-brand-500">
                    {s}
                    <span className="font-mono text-sm font-semibold uppercase text-muted">yd</span>
                  </p>
                  <p className="pt-1 text-sm text-charcoal-600">
                    {SIZE_GUIDE[s] ?? 'Roll-off dumpster'}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <p className="eyebrow text-brand-600">Accepted loads</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Materials accepted
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {materials.map((id) => {
                const label = MATERIALS.find((m) => m.id === id)?.label ?? id;
                return (
                  <li
                    key={id}
                    className="chip border-2 border-charcoal-900 bg-white px-3 py-1.5 text-charcoal-800"
                  >
                    {label}
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <p className="eyebrow text-brand-600">Spec sheet</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
              Pricing &amp; placement
            </h2>
            <dl className="mt-5 divide-y-2 divide-charcoal-100 border-2 border-charcoal-900 bg-white shadow-[4px_4px_0_0_#121417]">
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Pricing notes
                </dt>
                <dd className="text-sm text-charcoal-800">
                  {op.pricingNotes ||
                    'Contact operator for an all-in quote including delivery and dump fees.'}
                </dd>
              </div>
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Included tonnage
                </dt>
                <dd className="font-mono text-sm font-semibold text-ink">
                  {op.includedTonnage != null ? `~${op.includedTonnage} tons` : '—'}
                </dd>
              </div>
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Overage rate
                </dt>
                <dd className="font-mono text-sm font-semibold text-ink">
                  {op.overageRate != null ? `~${formatCurrency(op.overageRate)}/ton` : '—'}
                </dd>
              </div>
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Driveway suitable
                </dt>
                <dd className="text-sm text-charcoal-800">
                  <span className="font-mono font-semibold text-ink">
                    {op.drivewaySuitable ? 'Yes' : 'Limited / ask'}
                  </span>
                  {op.drivewayNotes && (
                    <span className="mt-1 block text-muted">{op.drivewayNotes}</span>
                  )}
                </dd>
              </div>
              <div className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-4">
                <dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                  Same-day capable
                </dt>
                <dd className="font-mono text-sm font-semibold text-ink">
                  {op.sameDayCapable ? 'Yes (when available)' : 'Not listed'}
                </dd>
              </div>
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
                  {op.licenseNotes && (
                    <span className="mt-1 block text-muted">
                      License notes: {op.licenseNotes}
                    </span>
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
          </section>

          {cities.length > 0 && (
            <section>
              <p className="eyebrow text-brand-600">Coverage</p>
              <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
                Service areas
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {cities.map((c) => (
                  <li key={c} className="chip bg-charcoal-100 px-3 py-1.5 text-charcoal-700">
                    {c}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6" id="quote">
          <QuoteForm
            mode="direct"
            operatorId={op.id}
            operatorName={op.name}
            defaultZip={search.zip ?? ''}
            defaultSize={search.size ?? ''}
            defaultMaterial={search.material ?? ''}
            turnstileSiteKey={turnstileSiteKey}
          />
          <ClaimListing
            operatorId={op.id}
            operatorName={op.name}
            claimStatus={op.claimStatus ?? 'unclaimed'}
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
              <Link to="/guides/$slug" params={{ slug: 'dumpster-size-guide' }}>
                Size guide
              </Link>
              {' · '}
              <Link to="/guides/$slug" params={{ slug: 'dumpster-permits-overview' }}>
                Permits
              </Link>
            </p>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-charcoal-900 bg-charcoal-900 p-3 sm:hidden">
        <div className="flex gap-2">
          {op.phone && (
            <a href={`tel:${op.phone}`} className="btn-secondary flex-1 bg-white text-center text-xs">
              Call
            </a>
          )}
          <a href="#quote" className="btn-primary flex-1 text-center text-xs">
            Get a free quote
          </a>
        </div>
      </div>
    </>
  );
}
