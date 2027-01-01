import { createFileRoute, Link, notFound } from '@tanstack/react-router';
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
import { hreflangLinks } from '../../lib/es';
import { getGuideBySlug, getRelatedGuides } from '../../lib/guides';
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
    const relatedGuides = getRelatedGuides(guide.slug, 4).map((g) => ({
      slug: g.slug,
      title: g.title,
      description: g.description,
      category: g.category,
    }));
    return { guide, relatedGuides };
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { guide } = loaderData;
    const title = guidePageTitle(guide);
    return pageSeoHead({
      path: `/guides/${guide.slug}`,
      title,
      description: guide.description,
      ogType: 'article',
      ogImage: guide.image,
      modifiedTime: guide.updated,
      alternates: hreflangLinks(`/guides/${guide.slug}`),
    });
  },
  component: GuideDetailPage,
});

function GuideDetailPage() {
  const { guide, relatedGuides } = Route.useLoaderData();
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
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4 font-mono text-xs uppercase tracking-widest text-muted">
              <Link to="/calculators/cubic-yard-calculator" className="font-semibold text-brand-600">
                Cubic yard calculator →
              </Link>
              <Link
                to="/calculators/dumpster-weight-calculator"
                className="font-semibold text-brand-600"
              >
                Weight &amp; shingle calculator →
              </Link>
              <Link to="/search" rel="nofollow" className="font-semibold text-brand-600">
                Browse all local operators →
              </Link>
            </div>
          </section>
          {relatedGuides.length > 0 && (
            <section
              aria-label="Related guides"
              className="card border-2 border-charcoal-900 p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-brand-600">
                    Keep reading
                  </p>
                  <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
                    Related Guides
                  </h2>
                </div>
                <Link
                  to="/guides"
                  className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-600"
                >
                  All guides →
                </Link>
              </div>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {relatedGuides.map((rel) => (
                  <li key={rel.slug}>
                    <article className="group relative flex h-full flex-col border-2 border-charcoal-200 bg-white p-4 transition hover:border-charcoal-900 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
                        {rel.category}
                      </p>
                      <h3 className="mt-1 text-sm font-bold text-ink">
                        <Link
                          to="/guides/$slug"
                          params={{ slug: rel.slug }}
                          className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                        >
                          {rel.title}
                        </Link>
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted">
                        {rel.description}
                      </p>
                    </article>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </article>

      <MobileMonetizationBar context="guide" slug={guide.slug} />
    </>
  );
}
