import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { EsCallPhrases } from '../components/es/EsCallPhrases';
import { EsJunkCallout, EsMobileBar, EsQuoteBox } from '../components/es/EsQuoteBox';
import {
  ES_DIRECTORY_PATH,
  esCityPath,
  esStatePath,
  getEsState,
  getEsStates,
  hreflangLinks,
} from '../lib/es';
import { breadcrumbJsonLd, itemListJsonLd, pageSeoHead } from '../lib/seo';
import { safeJsonLdStringify } from '../lib/urls';
import { getStateData } from '../server/public';
import { Route as RootRoute } from './__root';

export const Route = createFileRoute('/es/renta-de-dompes/$state/')({
  loader: async ({ params }) => {
    const esState = getEsState(params.state);
    if (!esState) throw notFound();
    const stateData = await getStateData({ data: { state: esState.state } }).catch(() => null);
    const cityCounts = new Map(
      (stateData?.cities ?? []).map((c) => [c.slug, c.operatorCount] as const),
    );
    return {
      esState,
      totalOperators: stateData?.operators.length ?? 0,
      cityOperatorCounts: Object.fromEntries(
        esState.cities.map((c) => [c.city, cityCounts.get(c.city) ?? 0]),
      ),
    };
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { esState } = loaderData;
    const path = esStatePath(esState.state);
    const cityNames = esState.cities.map((c) => c.name).join(' y ');
    const leadTerm = esState.cities[0]?.term ?? 'Renta de dompes';
    return pageSeoHead({
      path,
      title: `${leadTerm} en ${esState.name} (${esState.abbr}): Precios y Ciudades`,
      description: `Compare precios, medidas de 10 a 40 yardas y compañías locales de ${leadTerm.toLowerCase()} en ${esState.name}, incluyendo ${cityNames}.`,
      locale: 'es_US',
      alternates: hreflangLinks(path),
    });
  },
  component: SpanishStatePage,
});

function SpanishStatePage() {
  const { esState, totalOperators, cityOperatorCounts } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();
  const pageUrl = `${siteUrl}${esStatePath(esState.state)}`;
  const otherStates = getEsStates().filter((s) => s.state !== esState.state);
  const leadTerm = esState.cities[0]?.term ?? 'Renta de dompes';
  const quoteCtx = {
    src: 'es_state',
    state: esState.abbr,
    stateSlug: esState.state,
  } as const;

  const jsonLdItems = [
    itemListJsonLd(
      esState.cities.map((c) => ({
        name: `${c.term} en ${c.name}, ${c.abbr}`,
        url: `${siteUrl}${esCityPath(c)}`,
      })),
      `${leadTerm} en ${esState.name}`,
    ),
    breadcrumbJsonLd([
      { name: 'Inicio', url: `${siteUrl}/es` },
      { name: 'Renta de dompes', url: `${siteUrl}${ES_DIRECTORY_PATH}` },
      { name: esState.name, url: pageUrl },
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
            <Link
              to="/es/renta-de-dompes"
              className="text-charcoal-400 no-underline hover:text-brand-400"
            >
              Renta de dompes
            </Link>
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">{esState.name}</span>
          </nav>
          <h1 className="mt-6 max-w-3xl font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            {leadTerm} en <span className="text-brand-500">{esState.name}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Consulte precios locales, requisitos de permisos y compañías de contenedores en{' '}
            {esState.name}
            {totalOperators > 0
              ? ` (${totalOperators} compañías verificadas en el estado)`
              : ''}
            .
          </p>
        </div>
      </div>

      <div className="container-page max-w-4xl space-y-10 py-10 pb-24 sm:pb-10">
        <section>
          <p className="eyebrow text-brand-600">Ciudades en {esState.name}</p>
          <h2 className="mt-1 font-display text-2xl uppercase tracking-tight text-ink">
            Guías y compañías locales
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {esState.cities.map((c) => {
              const count = cityOperatorCounts[c.city] ?? 0;
              return (
                <li
                  key={c.city}
                  className="card group relative p-5 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-500"
                >
                  <div className="border-l-4 border-brand-500 pl-3">
                    <h3 className="text-lg font-bold">
                      <Link
                        to="/es/renta-de-dompes/$state/$city"
                        params={{ state: c.state, city: c.city }}
                        className="text-ink no-underline after:absolute after:inset-0 group-hover:text-brand-600 hover:text-brand-600 focus-visible:outline-none"
                      >
                        {c.name}, {c.abbr}
                      </Link>
                    </h3>
                    {count > 0 && (
                      <p className="mt-0.5 font-mono text-xs uppercase tracking-widest text-muted">
                        {count} {count === 1 ? 'compañía local' : 'compañías locales'}
                      </p>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-charcoal-700">{c.summary}</p>
                  <span
                    aria-hidden="true"
                    className="mt-3 block font-mono text-xs font-semibold uppercase tracking-widest text-brand-600"
                  >
                    Ver precios y compañías →
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-sm text-charcoal-700">
            ¿Necesita otra ciudad en {esState.name}?{' '}
            <Link
              to="/dumpster-rental/$state"
              params={{ state: esState.state }}
              className="font-semibold"
            >
              Ver todas las ciudades de {esState.name} (en inglés)
            </Link>
            .
          </p>
        </section>

        <EsQuoteBox {...quoteCtx} areaLabel={esState.name} />
        <EsCallPhrases />
        <EsJunkCallout {...quoteCtx} />

        {otherStates.length > 0 && (
          <section className="card p-6">
            <h2 className="font-display text-xl uppercase tracking-tight text-ink">
              Otros estados en español
            </h2>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
              {otherStates.map((s) => (
                <li key={s.state}>
                  <Link to="/es/renta-de-dompes/$state" params={{ state: s.state }}>
                    {s.name} ({s.abbr})
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/es/renta-de-dompes">Ver todos los estados →</Link>
              </li>
            </ul>
          </section>
        )}
      </div>
      <EsMobileBar {...quoteCtx} />
    </>
  );
}
