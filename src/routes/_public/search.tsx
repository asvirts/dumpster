import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { FilterBar } from '../../components/FilterBar';
import { MapView } from '../../components/MapView';
import { OperatorCard } from '../../components/OperatorCard';
import {
  JunkRemovalCallout,
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { SearchForm } from '../../components/SearchForm';
import {
  getDefaultProjectCategories,
  getProjectCategoriesForMaterials,
} from '../../lib/angi-links';
import { locationLabel, placeLabel } from '../../lib/place-label';
import { pageSeoHead, pageTitle } from '../../lib/seo';
import { NEARBY_MILES } from '../../lib/nearby';
import { getSearchData } from '../../server/public';

type SearchParams = {
  q?: string;
  size?: string;
  material?: string;
  driveway?: string;
  sameDay?: string;
  verified?: string;
  brokers?: string;
  sort?: 'quality' | 'price' | 'distance';
};

export const Route = createFileRoute('/_public/search')({
  validateSearch: (search: Record<string, unknown>): SearchParams => {
    const str = (k: string) => {
      const v = search[k];
      if (typeof v === 'string' && v !== '') return v;
      if (typeof v === 'number' && Number.isFinite(v)) return String(v);
      return undefined;
    };
    const rawSort = str('sort');
    const sort =
      rawSort === 'price' || rawSort === 'distance' || rawSort === 'quality'
        ? rawSort
        : undefined;
    return {
      q: str('q'),
      size: str('size'),
      material: str('material'),
      driveway: str('driveway'),
      sameDay: str('sameDay'),
      verified: str('verified'),
      brokers: str('brokers'),
      sort,
    };
  },
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => getSearchData({ data: deps }),
  head: ({ loaderData }) => {
    const city = loaderData?.city;
    const title = pageTitle(city ? `${city.name} Dumpster Rental` : 'Search');
    const description = `Compare local dumpster rental operators${city ? ` in ${city.name}, ${city.state}` : ''}.`;
    return pageSeoHead({
      path: '/search',
      title,
      description,
      noIndex: true,
    });
  },
  component: SearchPage,
});

function SearchPage() {
  const { operators: results, city, location, nameMatched } = Route.useLoaderData();
  const search = Route.useSearch();
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const q = search.q ?? '';
  const size = search.size ?? '';
  const material = search.material ?? '';
  const driveway = search.driveway ?? '';
  const sameDay = search.sameDay ?? '';
  const verified = search.verified ?? '1';
  const brokers = search.brokers ?? '0';
  const sort = search.sort ?? 'quality';

  const place = location?.kind === 'place' ? location.place : null;
  const areaLabel = locationLabel(location);
  const zip = place?.zip;
  const cityName = city?.name ?? place?.name;
  const cityState = city?.state ?? place?.state;
  const hasFilters = Boolean(size || material || driveway || sameDay);
  // Text we couldn't place, and which isn't a hauler's name either.
  const unknownPlace = Boolean(q) && !location && !nameMatched;
  const projectPros = material
    ? getProjectCategoriesForMaterials([material], 3)
    : getDefaultProjectCategories(3);

  const markers = results
    .filter((o) => o.hqLat != null && o.hqLng != null)
    .map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      lat: o.hqLat as number,
      lng: o.hqLng as number,
    }));

  const heading = areaLabel
    ? `Dumpster rentals ${place ? 'near' : 'in'} ${areaLabel}`
    : q
      ? `Results for “${q}”`
      : 'Search dumpster rentals';

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  }

  return (
    <>
      <div className="border-b-2 border-charcoal-900 bg-charcoal-900 py-10 text-white">
        <div className="container-page">
          <p className="eyebrow text-brand-400">Operator search</p>
          <h1 className="mt-2 font-display text-3xl uppercase tracking-tight sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-3 font-mono text-xs uppercase tracking-widest text-charcoal-300">
            <span className="font-bold text-brand-400">{results.length}</span> operator
            {results.length === 1 ? '' : 's'} {place ? `within ${NEARBY_MILES} miles` : 'found'}
            {city && (
              <>
                {' '}
                ·{' '}
                <Link
                  to="/dumpster-rental/$state/$city"
                  params={{ state: city.stateSlug, city: city.slug }}
                  className="font-semibold text-brand-400 underline decoration-2 underline-offset-4 hover:text-brand-300"
                >
                  City guide for {city.name}
                </Link>
              </>
            )}
          </p>
          <div className="mt-6 max-w-2xl border-2 border-charcoal-600 bg-charcoal-800 p-3">
            <SearchForm
              key={q || city?.id || 'empty'}
              initialQ={q || (city ? `${city.name}, ${city.state}` : '')}
            />
          </div>
        </div>
      </div>

      <div className="container-page py-8 pb-24 sm:pb-8">
        <div className="grid gap-8 lg:grid-cols-[240px_1fr_minmax(280px,360px)]">
          <aside>
            <FilterBar
              q={q || (city ? `${city.name}, ${city.state}` : '')}
              size={size}
              material={material}
              driveway={driveway}
              sameDay={sameDay}
              verified={verified}
              brokers={brokers}
              sort={sort}
            />
          </aside>

          <div className="space-y-4">
            {location?.kind === 'ambiguous' ? (
              <div className="card p-8">
                <p className="font-display text-xl uppercase tracking-tight text-ink">
                  Which “{q}” do you mean?
                </p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {location.options.map((option) => (
                    <li key={option.state}>
                      <Link
                        to="/search"
                        search={{ ...search, q: placeLabel(option) }}
                        rel="nofollow"
                        className="btn-secondary text-xs"
                      >
                        {placeLabel(option)}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm text-muted">
                  Not listed? Add your state or search by ZIP code.
                </p>
              </div>
            ) : unknownPlace ? (
              <div className="card p-8 text-center">
                <p className="font-display text-xl uppercase tracking-tight text-ink">
                  We couldn’t find “{q}”
                </p>
                <p className="mt-2 text-sm text-muted">
                  Try a 5-digit ZIP code, or a city and state such as Houston, TX.
                </p>
              </div>
            ) : results.length === 0 ? (
              <>
                <PartnerQuoteBox
                  context="search"
                  variant="empty-area"
                  city={cityName}
                  state={cityState}
                  citySlug={city?.slug}
                  stateSlug={city?.stateSlug}
                  zip={zip}
                  size={size}
                  locationLabel={areaLabel ?? undefined}
                />
                <JunkRemovalCallout
                  context="search"
                  city={cityName}
                  state={cityState}
                  size={size}
                />
                <div className="card p-8 text-center">
                  <p className="font-display text-xl uppercase tracking-tight text-ink">
                    {areaLabel && !hasFilters
                      ? `No haulers listed near ${areaLabel} yet`
                      : 'No directory listings match those filters'}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    Use the partner quote box above to check local availability in your ZIP code
                    {hasFilters ? ', or clear some filters.' : '.'}
                  </p>
                </div>
              </>
            ) : (
              <>
                {results.map((op) => {
                  const checked = compareIds.includes(op.id);
                  return (
                    <OperatorCard
                      key={op.id}
                      operator={op}
                      compareChecked={checked}
                      compareDisabled={!checked && compareIds.length >= 4}
                      onCompareToggle={toggleCompare}
                    />
                  );
                })}
                <PartnerQuoteBox
                  context="search"
                  variant="default"
                  city={cityName}
                  state={cityState}
                  citySlug={city?.slug}
                  stateSlug={city?.stateSlug}
                  zip={zip}
                  size={size}
                  locationLabel={areaLabel ?? undefined}
                />
                {(size === '10' || size === '12' || material === 'household') && (
                  <JunkRemovalCallout
                    context="search"
                    city={cityName}
                    state={cityState}
                    size={size}
                  />
                )}
              </>
            )}

            <ProjectProsBox
              context="search"
              categories={projectPros}
              city={cityName}
              state={cityState}
              citySlug={city?.slug}
              stateSlug={city?.stateSlug}
              zip={zip}
              size={size || undefined}
            />

            {compareIds.length > 0 && (
              <div
                id="compare-bar"
                className="fixed inset-x-0 bottom-0 z-30 border-t-4 border-brand-500 bg-charcoal-900 p-4 text-white shadow-[0_-4px_20px_rgba(0,0,0,0.4)]"
              >
                <div className="container-page flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono text-xs font-semibold uppercase tracking-widest">
                    <span className="text-brand-400">{compareIds.length}</span> selected for
                    comparison (max 4)
                  </p>
                  <Link
                    to="/compare"
                    search={{ ids: compareIds.join(',') }}
                    rel="nofollow"
                    aria-disabled={compareIds.length < 2 || undefined}
                    tabIndex={compareIds.length < 2 ? -1 : undefined}
                    className={[
                      'btn-primary',
                      compareIds.length < 2 ? 'pointer-events-none opacity-50' : '',
                    ].join(' ')}
                  >
                    Compare selected haulers
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="hidden lg:block">
            <div className="sticky top-20">
              <MapView
                markers={markers}
                centerLat={place?.lat ?? city?.lat}
                centerLng={place?.lng ?? city?.lng}
                zoom={place || city ? 9 : 4}
              />
            </div>
          </div>
        </div>

        <div className="mt-8 lg:hidden">
          <MapView
            markers={markers}
            centerLat={place?.lat ?? city?.lat}
            centerLng={place?.lng ?? city?.lng}
            zoom={place || city ? 9 : 4}
          />
        </div>
      </div>

      {compareIds.length === 0 && (
        <MobileMonetizationBar
          context="search"
          city={cityName}
          state={cityState}
          citySlug={city?.slug}
          stateSlug={city?.stateSlug}
          size={size}
        />
      )}
    </>
  );
}
