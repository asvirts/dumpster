import { createFileRoute, Link } from '@tanstack/react-router';
import { EsCallPhrases } from '../components/es/EsCallPhrases';
import { EsJunkCallout, EsMobileBar, EsQuoteBox } from '../components/es/EsQuoteBox';
import { ES_CITIES, ES_HOME_PATH, hreflangLinks } from '../lib/es';
import { faqJsonLd, pageSeoHead } from '../lib/seo';
import { safeJsonLdStringify } from '../lib/urls';

const faqs = [
  {
    question: '¿Cuánto cuesta la renta de un dompe para basura?',
    answer:
      'Entre $250 y $850 por 7 días en la mayoría de las ciudades. El de 20 yardas, el más pedido, cuesta normalmente entre $350 y $575 con 2 a 4 toneladas incluidas.',
  },
  {
    question: '¿Qué tamaño de dompe necesito?',
    answer:
      'Para un garaje o un baño chico, 10 o 12 yardas. Para una cocina, 15. Para un techo o limpiar toda la casa, 20. Para remodelaciones grandes, 30 o 40.',
  },
  {
    question: '¿Es lo mismo dompe, dumpster y contenedor de basura?',
    answer:
      'Sí. En inglés se llama dumpster o roll-off. Cuando llame, pida un "roll-off dumpster" y diga el tamaño en yardas.',
  },
  {
    question: '¿Necesito un permiso?',
    answer:
      'En su propia entrada normalmente no. En la calle casi siempre sí, y puede costar de $20 a $150 o más. Pregunte a la compañía quién saca el permiso.',
  },
];

export const Route = createFileRoute('/es/')({
  headers: () => ({
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
  }),
  head: () =>
    pageSeoHead({
      path: ES_HOME_PATH,
      title: 'Renta de Dompes para Basura Cerca de Mí: Precios 2027',
      description:
        'Renta de dompes para basura desde $250. Compare precios, medidas de 10 a 40 yardas y compañías locales en Los Ángeles, Houston, Dallas, Miami y Las Vegas.',
      locale: 'es_US',
      alternates: hreflangLinks(ES_HOME_PATH),
    }),
  component: SpanishHome,
});

const sizes = [
  { yards: 10, price: '$250–$450', use: 'Garaje, baño chico, concreto o tierra' },
  { yards: 15, price: '$325–$525', use: 'Cocina, pisos' },
  { yards: 20, price: '$350–$575', use: 'Techo, limpiar toda la casa' },
  { yards: 30, price: '$450–$725', use: 'Remodelación grande' },
  { yards: 40, price: '$550–$875 o más', use: 'Obra comercial, demolición' },
];

function SpanishHome() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(faqJsonLd(faqs)) }}
      />
      <div className="border-b-2 border-charcoal-900 bg-charcoal-900 py-10 text-white sm:py-14">
        <div className="container-page">
          <h1 className="max-w-3xl font-display text-3xl uppercase leading-tight tracking-tight sm:text-5xl">
            Renta de dompes <span className="text-brand-500">para basura</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-charcoal-200">
            Vea cuánto cuesta, qué tamaño necesita y qué compañías locales puede llamar. Los precios
            empiezan en unos $250 por 7 días.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href="#cotizaciones" className="btn-primary">
              Comparar precios
            </a>
            <a href="#ciudades" className="btn-outline-light">
              Ver ciudades
            </a>
          </div>
        </div>
      </div>

      <div className="container-page max-w-4xl space-y-10 py-10 pb-24 sm:pb-10">
        <section>
          <h2 className="font-display text-2xl uppercase tracking-tight text-ink">
            Precios por tamaño
          </h2>
          <div className="prose-guide mt-4 max-w-none overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th scope="col">Tamaño</th>
                  <th scope="col">Precio típico (7 días)</th>
                  <th scope="col">Para qué sirve</th>
                </tr>
              </thead>
              <tbody>
                {sizes.map((s) => (
                  <tr key={s.yards}>
                    <td>{s.yards} yardas</td>
                    <td>{s.price}</td>
                    <td>{s.use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-2 text-sm font-medium">
            <li>
              <Link to="/es/$slug" params={{ slug: 'cuanto-cuesta-rentar-un-dompe' }}>
                Qué incluye el precio y qué cargos extra hay →
              </Link>
            </li>
            <li>
              <Link to="/es/$slug" params={{ slug: 'medidas-de-dompes' }}>
                Medidas de cada dompe en pies y metros →
              </Link>
            </li>
            <li>
              <Link to="/es/$slug" params={{ slug: 'que-se-puede-tirar-en-un-dompe' }}>
                Qué se puede tirar y qué está prohibido →
              </Link>
            </li>
          </ul>
        </section>

        <section id="ciudades" className="scroll-mt-24">
          <h2 className="font-display text-2xl uppercase tracking-tight text-ink">
            Compañías por ciudad
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {ES_CITIES.map((c) => (
              <li
                key={c.city}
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
            ¿Vive en otra ciudad?{' '}
            <Link to="/search" rel="nofollow" className="font-semibold">
              Busque en el directorio completo (en inglés)
            </Link>
            .
          </p>
        </section>

        <EsQuoteBox src="es_home" />
        <EsCallPhrases />

        <section className="card p-6">
          <h2 className="font-display text-xl uppercase tracking-tight text-ink">
            Preguntas frecuentes
          </h2>
          <div className="mt-4 divide-y divide-border">
            {faqs.map((f) => (
              <details key={f.question} className="py-3">
                <summary className="cursor-pointer font-semibold text-ink">{f.question}</summary>
                <p className="mt-1.5 text-sm leading-relaxed text-charcoal-700">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <EsJunkCallout src="es_home" />
      </div>
      <EsMobileBar src="es_home" />
    </>
  );
}
