import { createFileRoute, Link } from '@tanstack/react-router';
import { EsCallPhrases } from '../components/es/EsCallPhrases';
import { EsJunkCallout, EsMobileBar, EsQuoteBox } from '../components/es/EsQuoteBox';
import {
  ES_CITIES,
  ES_DIRECTORY_PATH,
  esCityPath,
  esStatePath,
  getEsStates,
  hreflangLinks,
} from '../lib/es';
import { breadcrumbJsonLd, itemListJsonLd, pageSeoHead } from '../lib/seo';
import { safeJsonLdStringify } from '../lib/urls';
import { Route as RootRoute } from './__root';

export const Route = createFileRoute('/es/renta-de-dompes/')({
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: () =>
    pageSeoHead({
      path: ES_DIRECTORY_PATH,
      title: 'Renta de Dompes por Estado y Ciudad en EE. UU. | Precios 2027',
      description:
        'Compare compañías locales de renta de dompes para basura por estado y ciudad en California, Texas, Florida y Nevada. Precios típicos, medidas y permisos.',
      locale: 'es_US',
      alternates: hreflangLinks(ES_DIRECTORY_PATH),
    }),
  component: SpanishDirectoryIndexPage,
});

function SpanishDirectoryIndexPage() {
  const { siteUrl } = RootRoute.useLoaderData();
  const states = getEsStates();
  const pageUrl = `${siteUrl}${ES_DIRECTORY_PATH}`;

  const jsonLdItems = [
    itemListJsonLd(
      ES_CITIES.map((c) => ({
        name: `${c.term} en ${c.name}, ${c.abbr}`,
        url: `${siteUrl}${esCityPath(c)}`,
      })),
      'Renta de dompes para basura por ciudad',
    ),
    breadcrumbJsonLd([
      { name: 'Inicio', url: `${siteUrl}/es` },
      { name: 'Renta de dompes', url: pageUrl },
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

      <div className="border-b-2 border-charcoal-900 bg-charcoal-900 py-8 text-white sm:py-12">
        <div className="container-page">
          <nav
            aria-label="Ruta de navegación"
            className="font-mono text-xs uppercase tracking-widest text-charcoal-400"
          >
            <Link to="/es" className="text-charcoal-400 no-underline hover:text-brand-400">
              Inicio
            </Link>
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">Renta de dompes</span>
          </nav>
          <h1 className="mt-6 max-w-3xl font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Renta de dompes <span className="text-brand-500">por estado y ciudad</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Elija su estado o ciudad para ver compañías locales, precios típicos de 10 a 40 yardas
            y requisitos de permisos en la calle.
          </p>
        </div>
      </div>

      <div className="container-page max-w-4xl space-y-10 py-10 pb-24 sm:pb-10">
        <section>
          <p className="eyebrow text-brand-600">Explorar por estado</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Estados disponibles en español
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {states.map((s) => (
              <li
                key={s.state}
                className="card group relative p-5 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500"
              >
                <div className="border-l-4 border-brand-500 pl-3">
                  <h3 className="text-lg font-bold">
                    <Link
                      to="/es/renta-de-dompes/$state"
                      params={{ state: s.state }}
                      className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                    >
                      {s.name} ({s.abbr})
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm text-charcoal-700">
                    {s.cities.map((c) => c.name).join(', ')}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="mt-3 block font-mono text-xs font-semibold uppercase tracking-widest text-brand-600"
                >
                  Ver ciudades en {s.name} →
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <p className="eyebrow text-brand-600">Directorio directo</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Todas las ciudades en español
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {ES_CITIES.map((c) => (
              <li
                key={`${c.state}-${c.city}`}
                className="card group relative p-5 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500"
              >
                <h3 className="text-lg font-bold">
                  <Link
                    to="/es/renta-de-dompes/$state/$city"
                    params={{ state: c.state, city: c.city }}
                    className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                  >
                    {c.name}, {c.abbr}
                  </Link>
                </h3>
                <p className="mt-1 text-sm text-charcoal-700">{c.summary}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-charcoal-700">
            ¿Busca otro estado o ciudad?{' '}
            <Link to="/dumpster-rental" className="font-semibold">
              Ver el directorio completo por estado (en inglés)
            </Link>
            .
          </p>
        </section>

        <EsQuoteBox src="es_directory" />
        <EsCallPhrases />
        <EsJunkCallout src="es_directory" />

        <section>
          <h2 className="font-display text-xl uppercase tracking-tight text-ink">Guías útiles</h2>
          <ul className="mt-3 space-y-2 text-sm font-medium">
            <li>
              <Link to="/es/$slug" params={{ slug: 'cuanto-cuesta-rentar-un-dompe' }}>
                Cuánto cuesta rentar un dompe, por tamaño →
              </Link>
            </li>
            <li>
              <Link to="/es/$slug" params={{ slug: 'medidas-de-dompes' }}>
                Medidas de los dompes de 10 a 40 yardas →
              </Link>
            </li>
            <li>
              <Link to="/es/$slug" params={{ slug: 'que-se-puede-tirar-en-un-dompe' }}>
                Qué se puede tirar y qué está prohibido →
              </Link>
            </li>
          </ul>
        </section>
      </div>
      <EsMobileBar src="es_directory" />
    </>
  );
}
