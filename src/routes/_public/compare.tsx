import { createFileRoute, Link } from '@tanstack/react-router';
import {
  MobileMonetizationBar,
  PartnerQuoteBox,
} from '../../components/PartnerQuoteBox';
import { ProjectProsBox } from '../../components/ProjectProsBox';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { getDefaultProjectCategories } from '../../lib/angi-links';
import { MATERIALS } from '../../lib/constants';
import { formatCurrency } from '../../lib/geo';
import { pageSeoHead, pageTitle } from '../../lib/seo';
import { getCompareData } from '../../server/public';

export const Route = createFileRoute('/_public/compare')({
  validateSearch: (search: Record<string, unknown>): { ids?: string } => ({
    ids: typeof search.ids === 'string' ? search.ids : undefined,
  }),
  loaderDeps: ({ search }) => ({ ids: search.ids }),
  loader: async ({ deps }) => {
    const ids = (deps.ids ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    return getCompareData({ data: { ids } });
  },
  head: () =>
    pageSeoHead({
      path: '/compare',
      title: pageTitle('Compare operators'),
      description: 'Compare verified local dumpster rental operators side by side.',
      noIndex: true,
    }),
  component: ComparePage,
});

function ComparePage() {
  const { items } = Route.useLoaderData();

  type Item = (typeof items)[number];
  const fields: { label: string; value: (item: Item) => string }[] = [
    {
      label: 'Typical price',
      value: ({ operator: op }) =>
        op.pricingMin != null && op.pricingMax != null
          ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
          : '—',
    },
    {
      label: 'Sizes',
      value: ({ sizes }) => sizes.map((y) => `${y} yd`).join(', ') || '—',
    },
    {
      label: 'Materials',
      value: ({ materials }) =>
        materials.map((m) => MATERIALS.find((x) => x.id === m)?.label ?? m).join(', ') || '—',
    },
    {
      label: 'Driveway-safe',
      value: ({ operator: op }) => (op.drivewaySuitable ? 'Yes' : 'Limited / ask'),
    },
    {
      label: 'Same-day',
      value: ({ operator: op }) => (op.sameDayCapable ? 'Yes' : 'No'),
    },
    {
      label: 'Broker',
      value: ({ operator: op }) => (op.isBroker ? 'Yes' : 'No — local operator'),
    },
    {
      label: 'Included tonnage',
      value: ({ operator: op }) =>
        op.includedTonnage != null ? `~${op.includedTonnage} tons` : '—',
    },
    {
      label: 'Overage rate',
      value: ({ operator: op }) =>
        op.overageRate != null ? `~${formatCurrency(op.overageRate)}/ton` : '—',
    },
  ];

  return (
    <>
      <div className="container-page py-10 pb-24 sm:pb-10">
        <p className="eyebrow text-brand-600">Head to head</p>
        <h1 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
          Compare dumpster operators
        </h1>
        <p className="mt-2 text-muted">Side-by-side spec sheet for up to 4 operators.</p>

        {items.length < 2 ? (
          <div className="card mt-8 p-8 text-center">
            <p className="font-display text-xl uppercase tracking-tight text-ink">
              Select at least 2 operators
            </p>
            <p className="mt-2 text-sm text-muted">Use the Compare checkboxes on search results.</p>
            <Link to="/search" className="btn-primary mt-5 inline-flex">
              Back to search
            </Link>
          </div>
        ) : (
          <div className="mt-8 overflow-x-auto border-2 border-charcoal-900 bg-white shadow-[4px_4px_0_0_#121417]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-charcoal-900 text-white">
                  <th className="p-3 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-300">
                    Feature
                  </th>
                  {items.map(({ operator: op }) => (
                    <th key={op.id} className="border-l-2 border-charcoal-700 p-3 align-bottom">
                      <Link
                        to="/operator/$slug"
                        params={{ slug: op.slug }}
                        className="font-bold text-white no-underline hover:text-brand-400"
                      >
                        {op.name}
                      </Link>
                      <div className="mt-2">
                        <VerifiedBadge
                          lastVerifiedAt={
                            op.verificationStatus === 'verified' ? op.lastVerifiedAt : null
                          }
                          isBroker={op.isBroker}
                          isDemo={op.isDemo}
                        />
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {fields.map((f, i) => (
                  <tr
                    key={f.label}
                    className={[
                      'border-t-2 border-charcoal-100',
                      i % 2 === 1 ? 'bg-charcoal-50' : '',
                    ].join(' ')}
                  >
                    <th className="p-3 font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                      {f.label}
                    </th>
                    {items.map((item) => (
                      <td
                        key={item.operator.id}
                        className="border-l-2 border-charcoal-100 p-3 font-mono text-xs font-medium text-charcoal-800"
                      >
                        {f.value(item)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-8 space-y-6">
          <PartnerQuoteBox context="compare" />
          <ProjectProsBox context="compare" categories={getDefaultProjectCategories(3)} />
        </div>
      </div>

      <MobileMonetizationBar context="compare" />
    </>
  );
}
