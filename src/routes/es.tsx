import { createFileRoute, Link, Outlet, useRouterState } from '@tanstack/react-router';
import { BRAND } from '../lib/constants';
import { englishPathFor, ES_CITIES } from '../lib/es';

export const Route = createFileRoute('/es')({
  component: SpanishLayout,
});

const guideLinks = [
  { slug: 'cuanto-cuesta-rentar-un-dompe', label: 'Precios' },
  { slug: 'medidas-de-dompes', label: 'Medidas' },
  { slug: 'que-se-puede-tirar-en-un-dompe', label: 'Qué se puede tirar' },
] as const;

function SpanishLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const englishHref = englishPathFor(pathname) ?? '/';

  return (
    <>
      <header className="sticky top-0 z-40 bg-charcoal-900 text-white">
        <div className="hazard-bar" aria-hidden="true" />
        <div
          data-nosnippet=""
          className="container-page flex h-16 items-center justify-between gap-4"
        >
          <Link
            to="/es"
            className="flex items-center gap-2.5 text-white no-underline hover:text-white"
          >
            <img
              src="/logo-mark.svg"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 shadow-[2px_2px_0_0_#ffc800]"
              aria-hidden="true"
            />
            <span className="font-display text-base uppercase tracking-tight sm:text-lg">
              {BRAND.name}
            </span>
          </Link>
          <nav className="flex items-center gap-1" aria-label="Principal">
            <Link
              to="/es/renta-de-dompes"
              className="hidden px-3 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-200 no-underline hover:text-brand-400 md:block"
            >
              Ciudades
            </Link>
            {guideLinks.map((l) => (
              <Link
                key={l.slug}
                to="/es/$slug"
                params={{ slug: l.slug }}
                className="hidden px-3 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-200 no-underline hover:text-brand-400 md:block"
              >
                {l.label}
              </Link>
            ))}
            <a
              href={englishHref}
              hrefLang="en"
              lang="en"
              className="px-3 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-brand-400 no-underline hover:underline"
            >
              English
            </a>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="mt-16 bg-charcoal-900 text-charcoal-200">
        <div className="hazard-bar" aria-hidden="true" />
        <div data-nosnippet="" className="container-page grid gap-10 py-14 sm:grid-cols-2">
          <nav aria-label="Ciudades">
            <p className="eyebrow text-brand-400">Ciudades</p>
            <ul className="mt-4 space-y-2 text-sm">
              {ES_CITIES.map((c) => (
                <li key={c.city}>
                  <Link
                    to="/es/renta-de-dompes/$state/$city"
                    params={{ state: c.state, city: c.city }}
                    className="text-charcoal-300 no-underline hover:text-brand-400"
                  >
                    {c.name}, {c.abbr}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/es/renta-de-dompes"
                  className="font-semibold text-white no-underline hover:text-brand-400"
                >
                  Todas las ciudades y estados →
                </Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="Guías">
            <p className="eyebrow text-brand-400">Guías</p>
            <ul className="mt-4 space-y-2 text-sm">
              {guideLinks.map((l) => (
                <li key={l.slug}>
                  <Link
                    to="/es/$slug"
                    params={{ slug: l.slug }}
                    className="text-charcoal-300 no-underline hover:text-brand-400"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/privacy"
                  className="text-charcoal-300 no-underline hover:text-brand-400"
                >
                  Privacidad (en inglés)
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-charcoal-300 no-underline hover:text-brand-400">
                  Términos de uso (en inglés)
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <div data-nosnippet="" className="border-t border-charcoal-700 py-5">
          <div className="container-page space-y-2 text-center font-mono text-xs text-charcoal-400">
            <p>
              © {new Date().getFullYear()} {BRAND.name}
            </p>
            <p className="text-[11px]">
              Aviso: {BRAND.name} participa en programas de afiliados y puede ganar una comisión
              cuando usted pide precios por medio de nuestros socios, sin costo extra para usted.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
