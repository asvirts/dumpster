import { useRouterState } from '@tanstack/react-router';
import { buildPartnerGoPath, type PublicPartnerInfo } from '../../lib/affiliates';
import { Route as RootRoute } from '../../routes/__root';
import { trackAffiliateClick } from '../PartnerQuoteBox';

export type EsQuoteContext = {
  /** Placement prefix. Always starts with "es_" so Spanish clicks can be told apart in reports. */
  src: `es_${string}`;
  city?: string;
  state?: string;
  citySlug?: string;
  stateSlug?: string;
  slug?: string;
};

function EsPartnerLink({
  partner,
  label,
  className,
  ctx,
}: {
  partner: PublicPartnerInfo;
  label: string;
  className: string;
  ctx: EsQuoteContext;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const cat = partner.id === 'angi' ? 'waste' : undefined;
  return (
    <a
      href={buildPartnerGoPath(partner.id, { ...ctx, from: pathname })}
      target="_blank"
      rel="sponsored noopener"
      onClick={() =>
        trackAffiliateClick(partner.id, {
          src: ctx.src,
          cat,
          city: ctx.city,
          state: ctx.state,
          slug: ctx.slug,
        })
      }
      className={className}
    >
      {label} →
    </a>
  );
}

function AffiliateNote() {
  return (
    <>
      Si pide precios por estos enlaces, Find A Dumpster puede ganar una comisión, sin costo extra
      para usted.{' '}
      <a href="/disclosure" hrefLang="en" className="underline hover:text-brand-600">
        Aviso de publicidad (en inglés)
      </a>
      .
    </>
  );
}

/**
 * Spanish version of PartnerQuoteBox. It uses the same configured partners and /go/ redirect.
 * The pay-per-call number is left out until we know that line is answered in Spanish.
 */
export function EsQuoteBox({ areaLabel, ...ctx }: EsQuoteContext & { areaLabel?: string }) {
  const { monetization } = RootRoute.useLoaderData();
  const partners = monetization.dumpsterPartners;
  if (partners.length === 0) return null;

  const heading = `Compare precios de varias compañías${areaLabel ? ` en ${areaLabel}` : ''}`;
  return (
    <section
      id="cotizaciones"
      className="card scroll-mt-24 overflow-hidden p-0"
      aria-label={heading}
      data-nosnippet=""
      data-monetization-box=""
      data-monetization-context={ctx.src}
    >
      <div className="hazard-bar" aria-hidden="true" />
      <div className="space-y-4 p-6">
        <div>
          <p className="eyebrow text-brand-600">Cotizaciones gratis</p>
          <h2 className="mt-1 font-display text-xl uppercase tracking-tight text-ink sm:text-2xl">
            {heading}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Ponga su código postal (ZIP) y reciba precios de compañías locales. Es gratis y no se
            compromete a nada. El formulario de nuestro socio puede estar en inglés.
          </p>
        </div>
        <div className="flex flex-col gap-2.5">
          {partners.map((partner, idx) => (
            <EsPartnerLink
              key={partner.id}
              partner={partner}
              ctx={ctx}
              label={
                partners.length === 1
                  ? 'Pedir precios gratis'
                  : `Pedir precios gratis en ${partner.name}`
              }
              className={[
                idx === 0 ? 'btn-primary' : 'btn-secondary',
                'w-full justify-center text-center',
              ].join(' ')}
            />
          ))}
        </div>
        <p className="border-t border-border pt-3 text-[11px] leading-relaxed text-muted">
          <AffiliateNote />
        </p>
      </div>
    </section>
  );
}

/** Spanish version of JunkRemovalCallout, for loads too small for a roll-off. */
export function EsJunkCallout(ctx: EsQuoteContext) {
  const { monetization } = RootRoute.useLoaderData();
  const partner = monetization.junkPartners[0];
  if (!partner) return null;

  return (
    <aside className="border-2 border-charcoal-900 bg-brand-50 p-5 shadow-[4px_4px_0_0_#121417]">
      <div data-nosnippet="">
        <h2 className="font-display text-lg uppercase tracking-tight text-ink">
          ¿Solo tiene unos cuantos muebles?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-charcoal-700">
          Para uno o dos muebles o poca basura, puede salir más barato que vengan a recogerla y se la
          lleven. En inglés se llama <em lang="en">junk removal</em>.
        </p>
        <div className="mt-4">
          <EsPartnerLink
            partner={partner}
            ctx={{ ...ctx, src: `${ctx.src}_junk` }}
            label="Comparar precios de recogida"
            className="btn-primary text-xs"
          />
        </div>
        <p className="mt-3 text-[11px] text-muted">
          <AffiliateNote />
        </p>
      </div>
    </aside>
  );
}

export function EsMobileBar(ctx: EsQuoteContext) {
  const { monetization } = RootRoute.useLoaderData();
  const partner = monetization.dumpsterPartners[0];
  if (!partner) return null;

  return (
    <div
      data-nosnippet=""
      className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-charcoal-900 bg-charcoal-900 p-3 sm:hidden"
    >
      <EsPartnerLink
        partner={partner}
        ctx={{ ...ctx, src: `${ctx.src}_mobile_bar` }}
        label="Pedir precios gratis"
        className="btn-primary w-full justify-center text-center text-xs"
      />
    </div>
  );
}
