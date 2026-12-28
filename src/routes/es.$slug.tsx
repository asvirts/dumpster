import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { EsJunkCallout, EsMobileBar, EsQuoteBox } from '../components/es/EsQuoteBox';
import { ES_CITIES, hreflangLinks } from '../lib/es';
import { getEsGuideBySlug } from '../lib/es-guides';
import { articleJsonLd, breadcrumbJsonLd, faqJsonLd, pageSeoHead } from '../lib/seo';
import { safeJsonLdStringify } from '../lib/urls';
import { Route as RootRoute } from './__root';

export const Route = createFileRoute('/es/$slug')({
  loader: ({ params }) => {
    const guide = getEsGuideBySlug(params.slug);
    if (!guide) throw notFound();
    return { guide };
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { guide } = loaderData;
    const path = `/es/${guide.slug}`;
    return pageSeoHead({
      path,
      title: guide.title,
      description: guide.description,
      ogType: 'article',
      modifiedTime: guide.updated,
      locale: 'es_US',
      alternates: hreflangLinks(path),
    });
  },
  component: SpanishGuidePage,
});

function SpanishGuidePage() {
  const { guide } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();
  const guideUrl = `${siteUrl}/es/${guide.slug}`;

  const jsonLdItems = [
    articleJsonLd({
      title: guide.title,
      description: guide.description,
      url: guideUrl,
      siteUrl,
      dateModified: guide.updated,
      inLanguage: 'es',
    }),
    breadcrumbJsonLd([
      { name: 'Inicio', url: `${siteUrl}/es` },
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
        <nav
          aria-label="Ruta de navegación"
          className="font-mono text-xs uppercase tracking-widest text-muted"
        >
          <Link to="/es" className="text-muted no-underline hover:text-brand-600">
            Inicio
          </Link>
          <span className="mx-2 text-charcoal-300">/</span>
          <span className="text-brand-600">{guide.category}</span>
        </nav>
        <h1 className="mt-8 max-w-3xl font-display text-3xl uppercase leading-tight tracking-tight text-ink sm:text-5xl">
          {guide.title}
        </h1>
        <div className="hazard-bar mt-8 max-w-3xl" aria-hidden="true" />
        <div
          className="prose-guide mt-8 overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: guide.html }}
        />
        <div className="mt-12 max-w-3xl space-y-6">
          <EsQuoteBox src="es_guide" slug={guide.slug} />
          <EsJunkCallout src="es_guide" slug={guide.slug} />
          <section className="card p-6">
            <h2 className="font-display text-xl uppercase tracking-tight text-ink">
              Compañías por ciudad
            </h2>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
              {ES_CITIES.map((c) => (
                <li key={c.city}>
                  <Link
                    to="/es/renta-de-dompes/$state/$city"
                    params={{ state: c.state, city: c.city }}
                  >
                    {c.name}, {c.abbr}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </article>
      <EsMobileBar src="es_guide" slug={guide.slug} />
    </>
  );
}
