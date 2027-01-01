import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { EsCallPhrases } from '../components/es/EsCallPhrases';
import { EsJunkCallout, EsMobileBar, EsQuoteBox } from '../components/es/EsQuoteBox';
import {
  ES_DIRECTORY_PATH,
  esCityPath,
  esStatePath,
  getEsCity,
  hreflangLinks,
  SPANISH_SPEAKING_OPERATORS,
} from '../lib/es';
import { formatCurrency } from '../lib/geo';
import { getOperatorContact } from '../lib/operator-contact';
import type { OperatorResult } from '../lib/search';
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd, pageSeoHead } from '../lib/seo';
import { stateName } from '../lib/states';
import { safeJsonLdStringify } from '../lib/urls';
import { getCityData } from '../server/public';
import { Route as RootRoute } from './__root';

export const Route = createFileRoute('/es/renta-de-dompes/$state/$city')({
  loader: async ({ params }) => {
    const es = getEsCity(params.state, params.city);
    if (!es) throw notFound();
    const data = await getCityData({ data: { state: es.state, city: es.city } });
    if (!data) throw notFound();
    return { es, cityName: data.city.name, operators: data.operators };
  },
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { es, operators } = loaderData;
    const path = esCityPath(es);
    return pageSeoHead({
      path,
      title: es.searchTitle,
      description: `${es.term} en ${es.name}. ${es.summary} Compañías locales y permisos.`,
      noIndex: operators.length === 0,
      locale: 'es_US',
      alternates: hreflangLinks(path),
    });
  },
  component: SpanishCityPage,
});

function EsOperatorCard({ op }: { op: OperatorResult }) {
  const contact = getOperatorContact(op);
  const hasPrice = op.pricingMin != null && op.pricingMax != null;
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="text-lg font-bold text-ink">{op.name}</h3>
        <p className="font-mono text-sm font-bold text-brand-600">
          {hasPrice
            ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
            : 'Llame para pedir precio'}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {SPANISH_SPEAKING_OPERATORS.has(op.slug) && (
          <span className="chip bg-brand-500 text-charcoal-900">Hablan español</span>
        )}
        {op.sizes.length > 0 && (
          <span className="chip bg-charcoal-900 text-brand-400">
            {op.sizes.join(', ')} yardas
          </span>
        )}
        {op.drivewaySuitable && (
          <span className="chip border-2 border-charcoal-200 text-charcoal-600">
            Apto para entrada de casa
          </span>
        )}
        {op.sameDayCapable && (
          <span className="chip border-2 border-charcoal-200 text-charcoal-600">
            Entrega el mismo día si hay disponible
          </span>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 border-t-2 border-charcoal-100 pt-4">
        {contact.phone && (
          <a href={contact.phone.href} className="btn-primary text-xs">
            Llamar {contact.phone.display}
            <span className="sr-only"> ({op.name})</span>
          </a>
        )}
        {contact.website && (
          <a
            href={contact.website.href}
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="btn-secondary text-xs"
          >
            Sitio web<span className="sr-only"> de {op.name}</span>{' '}
            <span aria-hidden="true">↗</span>
          </a>
        )}
        <Link to="/operator/$slug" params={{ slug: op.slug }} className="btn-secondary text-xs">
          Ver perfil (en inglés)<span className="sr-only"> de {op.name}</span>
        </Link>
      </div>
    </article>
  );
}

function SpanishCityPage() {
  const { es, cityName, operators } = Route.useLoaderData();
  const { siteUrl } = RootRoute.useLoaderData();
  const pageUrl = `${siteUrl}${esCityPath(es)}`;
  const esStateName = stateName(es.abbr);
  const quoteCtx = {
    src: 'es_city',
    city: cityName,
    state: es.abbr,
    citySlug: es.city,
    stateSlug: es.state,
  } as const;

  const faqs = [
    { question: `¿Cuánto cuesta rentar un dompe en ${es.name}?`, answer: es.pricing },
    { question: `¿Necesito permiso para un dompe en ${es.name}?`, answer: es.permit },
    { question: `¿Qué debo saber antes de la entrega en ${es.name}?`, answer: es.tips },
  ];

  const jsonLdItems = [
    ...(operators.length > 0
      ? [
          itemListJsonLd(
            operators.map((o) => ({ name: o.name, url: `${siteUrl}/operator/${o.slug}` })),
            `${es.term} en ${es.name}, ${es.abbr}`,
          ),
        ]
      : []),
    breadcrumbJsonLd([
      { name: 'Inicio', url: `${siteUrl}/es` },
      { name: 'Renta de dompes', url: `${siteUrl}${ES_DIRECTORY_PATH}` },
      { name: esStateName, url: `${siteUrl}${esStatePath(es.state)}` },
      { name: `${es.name}, ${es.abbr}`, url: pageUrl },
    ]),
    faqJsonLd(faqs),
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
            <Link
              to="/es/renta-de-dompes/$state"
              params={{ state: es.state }}
              className="text-charcoal-400 no-underline hover:text-brand-400"
            >
              {esStateName}
            </Link>
            <span className="mx-2 text-charcoal-600">/</span>
            <span className="text-brand-400">
              {es.name}, {es.abbr}
            </span>
          </nav>
          <h1 className="mt-6 font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            {es.term} en <span className="text-brand-500">{es.name}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">{es.summary}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {operators.length > 0 && (
              <a href="#companias" className="btn-primary">
                Ver compañías locales
              </a>
            )}
            <a
              href="#cotizaciones"
              className={operators.length > 0 ? 'btn-outline-light' : 'btn-primary'}
            >
              Comparar precios
            </a>
          </div>
        </div>
      </div>

      <div className="container-page max-w-4xl space-y-10 py-10 pb-24 sm:pb-10">
        {operators.length > 0 && (
          <section id="companias" className="scroll-mt-24">
            <h2 className="font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
              Compañías de dompes en {es.name}
            </h2>
            <p className="mt-2 text-sm text-charcoal-700">
              Puede llamarles directo. Donde dice «Hablan español», la compañía lo anuncia en su
              propio sitio web.
            </p>
            <div className="mt-5 space-y-4">
              {operators.map((op) => (
                <EsOperatorCard key={op.id} op={op} />
              ))}
            </div>
          </section>
        )}

        <EsQuoteBox {...quoteCtx} areaLabel={es.name} />

        {faqs.map((f) => (
          <section key={f.question}>
            <h2 className="font-display text-xl uppercase tracking-tight text-ink">{f.question}</h2>
            <p className="mt-2 leading-relaxed text-charcoal-700">{f.answer}</p>
          </section>
        ))}

        <EsCallPhrases />
        <EsJunkCallout {...quoteCtx} />

        <section>
          <h2 className="font-display text-xl uppercase tracking-tight text-ink">Más información</h2>
          <ul className="mt-3 space-y-2 text-sm font-medium">
            <li>
              <Link to="/es/$slug" params={{ slug: 'cuanto-cuesta-rentar-un-dompe' }}>
                Cuánto cuesta rentar un dompe, por tamaño
              </Link>
            </li>
            <li>
              <Link to="/es/$slug" params={{ slug: 'medidas-de-dompes' }}>
                Medidas de los dompes de 10 a 40 yardas
              </Link>
            </li>
            <li>
              <Link to="/es/$slug" params={{ slug: 'que-se-puede-tirar-en-un-dompe' }}>
                Qué se puede tirar y qué está prohibido
              </Link>
            </li>
          </ul>
        </section>
      </div>
      <EsMobileBar {...quoteCtx} />
    </>
  );
}
