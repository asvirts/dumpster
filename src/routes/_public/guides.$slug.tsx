import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { AdUnit } from '../../components/AdUnit';
import { AmazonCleanoutGearBox } from '../../components/AmazonCleanoutGearBox';
import { DiyHaulingGearBox } from '../../components/DiyHaulingGearBox';
import { DumpsterSizeEstimator } from '../../components/DumpsterSizeEstimator';
import { HomeWarrantyBox } from '../../components/HomeWarrantyBox';
import {
  JunkRemovalCallout,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { getGuideMonetizationModules } from '../../lib/affiliates';
import { getProjectCategoriesForGuide } from '../../lib/angi-links';
import { getColonyTargetsForGuide } from '../../lib/colony-links';
import { ADSENSE_CLIENT } from '../../lib/constants';
import { hreflangLinks } from '../../lib/es';
import { getGuideBySlug } from '../../lib/guides';
import {
  articleJsonLd,
  breadcrumbJsonLd,
  faqJsonLd,
  pageSeoHead,
  guidePageTitle,
} from '../../lib/seo';
import { safeJsonLdStringify } from '../../lib/urls';
import { Route as RootRoute } from '../__root';

export const Route = createFileRoute('/_public/guides/$slug')({
  loader: ({ params }) => {
    const guide = getGuideBySlug(params.slug);
    if (!guide) throw notFound();
    return { guide };
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { guide } = loaderData;
    const title = guidePageTitle(guide);
    return {
      ...pageSeoHead({
        path: `/guides/${guide.slug}`,
        title,
        description: guide.description,
        ogType: 'article',
        ogImage: guide.image,
        modifiedTime: guide.updated,
        alternates: hreflangLinks(`/guides/${guide.slug}`),
      }),
      scripts: [
        {
          src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`,
          async: true,
          crossOrigin: 'anonymous',
        },
      ],
    };
  },
  component: GuideDetailPage,
});

function GuideDetailPage() {
  const { guide } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();

  const guideUrl = `${siteUrl}/guides/${guide.slug}`;
  const ogImage = guide.image ? new URL(guide.image, siteUrl).toString() : undefined;
  const modules = getGuideMonetizationModules(guide.slug);
  const colonyPlan = getColonyTargetsForGuide(guide.slug);

  const jsonLdItems = [
    articleJsonLd({
      title: guide.title,
      description: guide.description,
      url: guideUrl,
      siteUrl,
      image: ogImage,
      datePublished: guide.updated,
      dateModified: guide.updated,
    }),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Guides', url: `${siteUrl}/guides` },
      { name: guide.title, url: guideUrl },
    ]),
    ...(guide.faqs.length > 0 ? [faqJsonLd(guide.faqs)] : []),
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

      <article className="container-page py-12 pb-24 sm:pb-12">
        <nav aria-label="Breadcrumb" className="font-mono text-xs uppercase tracking-widest text-muted">
          <Link to="/" className="text-muted no-underline hover:text-brand-600">
            Home
          </Link>
          <span className="mx-2 text-charcoal-300">/</span>
          <Link to="/guides" className="text-muted no-underline hover:text-brand-600">
            Guides
          </Link>
          <span className="mx-2 text-charcoal-300">/</span>
          <span className="text-brand-600">{guide.title}</span>
        </nav>
        <p className="eyebrow mt-8 text-brand-600">{guide.category}</p>
        <h1 className="mt-3 max-w-3xl font-display text-3xl uppercase leading-tight tracking-tight text-ink sm:text-5xl">
          {guide.title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{guide.description}</p>
        {guide.image && (
          <figure className="mt-8 max-w-3xl overflow-hidden border-2 border-charcoal-900 bg-charcoal-900">
            <img
              src={guide.image}
              alt={guide.imageAlt ?? guide.title}
              width={1064}
              height={1600}
              className="h-auto max-h-[22rem] w-full object-cover object-center sm:max-h-[28rem]"
              loading="eager"
              decoding="async"
            />
            {guide.imageCredit && (
              <figcaption className="border-t-2 border-charcoal-700 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-charcoal-300">
                {guide.imageCreditUrl ? (
                  <a
                    href={guide.imageCreditUrl}
                    className="text-charcoal-200 no-underline hover:text-brand-400"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {guide.imageCredit}
                  </a>
                ) : (
                  guide.imageCredit
                )}
              </figcaption>
            )}
          </figure>
        )}
        <div className="hazard-bar mt-8 max-w-3xl" aria-hidden="true" />
        {guide.slug === 'dumpster-size-guide' && (
          <div className="mt-8 max-w-3xl">
            <DumpsterSizeEstimator compact />
          </div>
        )}
        <div
          className="prose-guide mt-10"
          dangerouslySetInnerHTML={{ __html: guide.html }}
        />

        <AdUnit slotKey={`guide-${guide.slug}`} className="mt-10 max-w-3xl" />

        <div className="mt-12 max-w-3xl space-y-6">
          <PartnerQuoteBox context="guide" slug={guide.slug} />
          {modules.junkRemoval && <JunkRemovalCallout context="guide" slug={guide.slug} />}
          {modules.projectPros && (
            <ProjectProsBox
              context="guide"
              categories={getProjectCategoriesForGuide(guide.slug)}
              slug={guide.slug}
            />
          )}
          {modules.homeWarranty && <HomeWarrantyBox context="guide" slug={guide.slug} />}
          {modules.diyGear && <DiyHaulingGearBox context="guide" slug={guide.slug} />}
          {modules.amazonGear && <AmazonCleanoutGearBox context="guide" slug={guide.slug} />}
          <section
            aria-label={colonyPlan.heading}
            className="card border-2 border-charcoal-900 p-5 sm:p-6"
          >
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-brand-600">
              Local Pricing &amp; Container Specs
            </p>
            <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
              {colonyPlan.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{colonyPlan.intro}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                  Popular Metro Markets
                </p>
                <ul className="mt-2 space-y-2 text-sm">
                  {colonyPlan.cities.map((target) => (
                    <li key={target.href}>
                      <a
                        href={target.href}
                        className="font-semibold text-brand-600 underline hover:text-brand-700"
                      >
                        {target.anchor}
                      </a>
                      <span className="block text-xs text-muted">{target.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                  Matched Roll-Off Sizes
                </p>
                <ul className="mt-2 space-y-2 text-sm">
                  {colonyPlan.sizes.map((target) => (
                    <li key={target.href}>
                      <a
                        href={target.href}
                        className="font-semibold text-brand-600 underline hover:text-brand-700"
                      >
                        {target.anchor}
                      </a>
                      <span className="block text-xs text-muted">{target.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-4 font-mono text-xs uppercase tracking-widest text-muted">
              <Link to="/search" className="font-semibold text-brand-600">
                Browse all local dumpster operators by city →
              </Link>
            </p>
          </section>
          <aside className="card p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
              Related Home &amp; Jobsite Tools
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {guide.slug.includes('roof') || guide.slug.includes('shingle') || guide.slug.includes('siding') ? (
                <>
                  Replacing gutters alongside a roof or exterior tear-off? Compare local
                  installers at{' '}
                  <a href="https://gutterdone.app/" target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">
                    Gutter Done
                  </a>
                  . Securing an active remodel or demolition site? Browse local perimeter fencing at{' '}
                  <a href="https://tempfencefinder.com/" target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">
                    TempFenceFinder
                  </a>
                  .
                </>
              ) : guide.slug.includes('garage') ? (
                <>
                  Converting a newly cleared garage into an indoor bay? Check ceiling and room
                  clearances with{' '}
                  <a href="https://golfsimfit.net/" target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">
                    GolfSimFit
                  </a>
                  , or size a backup generator and UPS for garage tools at{' '}
                  <a href="https://wattready.app/calculators/generator-wattage" target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">
                    WattReady
                  </a>
                  .
                </>
              ) : (
                <>
                  Coordinating a larger cleanout, remodel, or jobsite? Compare local perimeter
                  fencing at{' '}
                  <a href="https://tempfencefinder.com/" target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">
                    TempFenceFinder
                  </a>
                  , exterior gutter pros at{' '}
                  <a href="https://gutterdone.app/" target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">
                    Gutter Done
                  </a>
                  , or storm backup power calculators at{' '}
                  <a href="https://wattready.app/calculators/generator-wattage" target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">
                    WattReady
                  </a>
                  .
                </>
              )}
            </p>
          </aside>
        </div>
      </article>

      <MobileMonetizationBar context="guide" slug={guide.slug} />
    </>
  );
}
