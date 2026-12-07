import { createFileRoute, Link } from '@tanstack/react-router';
import { PartnerQuoteBox } from '../../components/PartnerQuoteBox';
import { ADSENSE_CLIENT } from '../../lib/constants';
import { getAllGuides } from '../../lib/guides';
import { pageTitle } from '../../lib/seo';

const TITLE = pageTitle('Dumpster Rental Guides');
const DESCRIPTION =
  'Size guides, materials, permits, and cost factors for smarter dumpster rentals.';

export const Route = createFileRoute('/_public/guides/')({
  loader: () => ({ guides: getAllGuides() }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: 'description', content: DESCRIPTION },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: DESCRIPTION },
    ],
    scripts: [
      {
        src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`,
        async: true,
        crossOrigin: 'anonymous',
      },
    ],
  }),
  component: GuidesIndexPage,
});

function GuidesIndexPage() {
  const { guides } = Route.useLoaderData();

  return (
    <>
      <div className="border-b-2 border-charcoal-900 bg-charcoal-900 py-12 text-white">
        <div className="container-page">
          <p className="eyebrow text-brand-400">Field manuals</p>
          <h1 className="mt-2 font-display text-3xl uppercase tracking-tight sm:text-5xl">
            Dumpster rental guides
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Practical education to avoid overages, permit surprises, and wrong-size containers.
          </p>
        </div>
      </div>
      <div className="container-page space-y-10 py-12">
        <ul className="grid gap-5 sm:grid-cols-2">
          {guides.map((g) => (
            <li key={g.slug}>
              <Link
                to="/guides/$slug"
                params={{ slug: g.slug }}
                className="card block p-6 text-ink no-underline"
              >
                <p className="eyebrow text-muted">{g.category}</p>
                <h2 className="mt-2 text-lg font-bold">{g.title}</h2>
                <p className="mt-2 text-sm text-muted">{g.description}</p>
                <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-widest text-brand-600">
                  Read the guide →
                </p>
              </Link>
            </li>
          ))}
        </ul>

        <PartnerQuoteBox context="guide" variant="compact" />
      </div>
    </>
  );
}
