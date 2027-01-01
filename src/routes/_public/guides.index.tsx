import { createFileRoute, Link } from '@tanstack/react-router';
import {
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { getDefaultProjectCategories } from '../../lib/angi-links';
import { getAllGuides, type Guide } from '../../lib/guides';
import { breadcrumbJsonLd, itemListJsonLd, pageSeoHead, pageTitle } from '../../lib/seo';
import { safeJsonLdStringify } from '../../lib/urls';
import { Route as RootRoute } from '../__root';

const TITLE = pageTitle('Dumpster Rental Guides & Comparisons');
const DESCRIPTION =
  'Dumpster rental prices, size guides, roof tear-off, deck demo, concrete driveway, kitchen remodel & estate cleanout math, plus street permit rules.';

const CATEGORY_SECTIONS: Array<{ key: string; eyebrow: string; heading: string }> = [
  {
    key: 'projects',
    eyebrow: 'Project sizing & cost',
    heading: 'Renovation, roofing, concrete & cleanout guides',
  },
  { key: 'basics', eyebrow: 'Core planning', heading: 'Pricing, sizes & rental basics' },
  {
    key: 'comparisons',
    eyebrow: 'Compare options',
    heading: 'Dumpsters vs. junk removal, Bagster & national haulers',
  },
  {
    key: 'materials',
    eyebrow: 'Disposal rules',
    heading: 'What can & cannot go in a dumpster',
  },
  { key: 'local', eyebrow: 'Municipal rules', heading: 'Permits & placement' },
];

export const Route = createFileRoute('/_public/guides/')({
  loader: () => ({ guides: getAllGuides() }),
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: () =>
    pageSeoHead({
      path: '/guides',
      title: TITLE,
      description: DESCRIPTION,
    }),
  component: GuidesIndexPage,
});

function GuidesIndexPage() {
  const { guides } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();

  const knownKeys = new Set(CATEGORY_SECTIONS.map((s) => s.key));
  const grouped: Array<{ eyebrow: string; heading: string; items: Guide[] }> = CATEGORY_SECTIONS.map(
    (sec) => ({
      eyebrow: sec.eyebrow,
      heading: sec.heading,
      items: guides.filter((g) => g.category === sec.key),
    }),
  ).filter((g) => g.items.length > 0);

  const otherGuides = guides.filter((g) => !knownKeys.has(g.category));
  if (otherGuides.length > 0) {
    grouped.push({ eyebrow: 'More guides', heading: 'Additional resources', items: otherGuides });
  }

  const jsonLdItems = [
    itemListJsonLd(
      guides.map((g) => ({ name: g.title, url: `${siteUrl}/guides/${g.slug}` })),
      'Dumpster rental guides',
    ),
    breadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Guides', url: `${siteUrl}/guides` },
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
      <div className="border-b-2 border-charcoal-900 bg-charcoal-900 py-12 text-white">
        <div className="container-page">
          <p className="eyebrow text-brand-400">Field manuals</p>
          <h1 className="mt-2 font-display text-3xl uppercase tracking-tight sm:text-5xl">
            Dumpster rental guides
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Practical pricing, sizing, disposal rules, and side-by-side comparisons to avoid weight
            overages, broker markups, and permit surprises.
          </p>
        </div>
      </div>
      <div className="container-page space-y-12 py-12 pb-24 sm:pb-12">
        <section className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/calculators/cubic-yard-calculator"
            className="card flex flex-col justify-between p-5 text-ink no-underline"
          >
            <div>
              <p className="eyebrow text-brand-600">Interactive tool</p>
              <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
                Cubic yard calculator
              </h2>
              <p className="mt-1.5 text-sm text-charcoal-700">
                Convert L × W × H in feet or inches to cubic feet, cubic yards, pickup loads &amp;
                dumpster size.
              </p>
            </div>
            <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
              Calculate cubic yards →
            </p>
          </Link>
          <Link
            to="/calculators/dumpster-weight-calculator"
            className="card flex flex-col justify-between p-5 text-ink no-underline"
          >
            <div>
              <p className="eyebrow text-brand-600">Interactive tool</p>
              <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">
                Dumpster &amp; shingle weight calculator
              </h2>
              <p className="mt-1.5 text-sm text-charcoal-700">
                Estimate tons for roofing shingles, concrete slabs, drywall, lumber &amp; junk to
                avoid overage fees.
              </p>
            </div>
            <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
              Calculate load weight →
            </p>
          </Link>
        </section>

        {grouped.map((group) => (
          <section key={group.heading}>
            <p className="eyebrow text-brand-600">{group.eyebrow}</p>
            <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
              {group.heading}
            </h2>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2">
              {group.items.map((g) => (
                <li key={g.slug}>
                  <article className="card group relative flex h-full flex-col p-6 text-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500">
                    <p className="eyebrow text-muted">{g.category}</p>
                    <h3 className="mt-2 text-lg font-bold">
                      <Link
                        to="/guides/$slug"
                        params={{ slug: g.slug }}
                        className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                      >
                        {g.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-sm text-muted">{g.description}</p>
                    <span
                      aria-hidden="true"
                      className="mt-auto pt-4 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600 group-hover:text-brand-700"
                    >
                      Read the guide →
                    </span>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <PartnerQuoteBox context="guide" />

        <ProjectProsBox
          context="guide_hub"
          categories={getDefaultProjectCategories(4)}
        />
      </div>

      <MobileMonetizationBar context="guide_hub" />
    </>
  );
}
