import type { ReactNode } from 'react';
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
import { getOperatorContact } from '../../lib/operator-contact';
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
      description: 'Compare local dumpster rental operators side by side.',
      noIndex: true,
    }),
  component: ComparePage,
});

function ComparePage() {
  const { items } = Route.useLoaderData();

  type Item = (typeof items)[number];
  const hasAnyTonnage = items.some((i) => i.operator.includedTonnage != null);
  const hasAnyOverage = items.some((i) => i.operator.overageRate != null);

  const fields: { label: string; render: (item: Item) => ReactNode }[] = [
    {
      label: 'Direct contact',
      render: ({ operator: op }) => {
        const contact = getOperatorContact(op);
        if (!contact.phone && !contact.website) {
          return (
            <Link to="/operator/$slug" params={{ slug: op.slug }} className="underline">
              View profile<span className="sr-only"> for {op.name}</span>
            </Link>
          );
        }
        return (
          <div className="flex flex-col gap-1">
            {contact.phone && (
              <a
                href={contact.phone.href}
                className="font-bold text-brand-600 no-underline hover:underline"
              >
                {contact.phone.display}
                <span className="sr-only"> ({op.name})</span>
              </a>
            )}
            {contact.website && (
              <a
                href={contact.website.href}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="text-charcoal-700 no-underline hover:text-brand-600 hover:underline"
              >
                {contact.website.label}
                <span className="sr-only"> ({op.name} website)</span>{' '}
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        );
      },
    },
    {
      label: 'Typical price',
      render: ({ operator: op }) =>
        op.pricingMin != null && op.pricingMax != null
          ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
          : 'Call for quote',
    },
    {
      label: 'Sizes',
      render: ({ sizes }) => sizes.map((y) => `${y} yd`).join(', ') || 'Call to confirm',
    },
    {
      label: 'Materials',
      render: ({ materials }) =>
        materials.map((m) => MATERIALS.find((x) => x.id === m)?.label ?? m).join(', ') ||
        'Call to confirm',
    },
    {
      label: 'Driveway-safe',
      render: ({ operator: op }) => (op.drivewaySuitable ? 'Yes' : 'Limited / ask'),
    },
    {
      label: 'Same-day',
      render: ({ operator: op }) => (op.sameDayCapable ? 'Yes' : 'Call to confirm'),
    },
    {
      label: 'Broker',
      render: ({ operator: op }) => (op.isBroker ? 'Yes' : 'No (local operator)'),
    },
    ...(hasAnyTonnage
      ? [
          {
            label: 'Included tonnage',
            render: ({ operator: op }: Item) =>
              op.includedTonnage != null ? `~${op.includedTonnage} tons` : 'Call to confirm',
          },
        ]
      : []),
    ...(hasAnyOverage
      ? [
          {
            label: 'Overage rate',
            render: ({ operator: op }: Item) =>
              op.overageRate != null ? `~${formatCurrency(op.overageRate)}/ton` : 'Call to confirm',
          },
        ]
      : []),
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
            <Link to="/search" rel="nofollow" className="btn-primary mt-5 inline-flex">
              Back to search
            </Link>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Operator comparison table"
            className="mt-8 overflow-x-auto border-2 border-charcoal-900 bg-white shadow-[4px_4px_0_0_#121417]"
          >
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <caption className="sr-only">
                Side-by-side comparison of selected local dumpster operators including direct
                contact info, pricing, sizes, and delivery specs.
              </caption>
              <thead>
                <tr className="bg-charcoal-900 text-white">
                  <th
                    scope="col"
                    className="p-3 font-mono text-xs font-semibold uppercase tracking-widest text-charcoal-300"
                  >
                    Feature
                  </th>
                  {items.map(({ operator: op }) => (
                    <th
                      key={op.id}
                      scope="col"
                      className="border-l-2 border-charcoal-700 p-3 align-bottom"
                    >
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
                    <th
                      scope="row"
                      className="p-3 font-mono text-xs font-semibold uppercase tracking-wider text-muted"
                    >
                      {f.label}
                    </th>
                    {items.map((item) => (
                      <td
                        key={item.operator.id}
                        className="border-l-2 border-charcoal-100 p-3 font-mono text-xs font-medium text-charcoal-800"
                      >
                        {f.render(item)}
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
