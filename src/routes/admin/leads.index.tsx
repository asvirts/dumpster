import { useState, type FormEvent } from 'react';
import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router';
import { LEAD_MODES, LEAD_STATUSES } from '../../lib/constants';
import { formatDate } from '../../lib/geo';
import { labelForMaterial } from '../../lib/lead-fields';
import { adminLeadAction, getAdminLeads } from '../../server/admin';

type AdminLeadsSearch = {
  status?: string;
  mode?: string;
  operator?: string;
  q?: string;
  from?: string;
  to?: string;
  ok?: string;
  err?: string;
};

export const Route = createFileRoute('/admin/leads/')({
  validateSearch: (search: Record<string, unknown>): AdminLeadsSearch => {
    const str = (k: string) =>
      typeof search[k] === 'string' && search[k] !== '' ? (search[k] as string) : undefined;
    return {
      status: str('status'),
      mode: str('mode'),
      operator: str('operator'),
      q: str('q'),
      from: str('from'),
      to: str('to'),
      ok: str('ok'),
      err: str('err'),
    };
  },
  loaderDeps: ({ search }) => ({
    status: search.status,
    mode: search.mode,
    operator: search.operator,
    q: search.q,
    from: search.from,
    to: search.to,
  }),
  loader: async ({ deps }) => getAdminLeads({ data: deps }),
  component: AdminLeadsPage,
});

function AdminLeadsPage() {
  const { rows, operatorOptions } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const [flash, setFlash] = useState<string | null>(search.ok ?? null);
  const [flashErr, setFlashErr] = useState<string | null>(search.err ?? null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const exportParams = new URLSearchParams();
  if (search.status) exportParams.set('status', search.status);
  if (search.mode) exportParams.set('mode', search.mode);
  if (search.operator) exportParams.set('operator', search.operator);
  if (search.q) exportParams.set('q', search.q);
  if (search.from) exportParams.set('from', search.from);
  if (search.to) exportParams.set('to', search.to);

  function handleFilter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => fd.get(k)?.toString().trim() || undefined;
    navigate({
      to: '/admin/leads',
      search: {
        q: get('q'),
        status: get('status'),
        mode: get('mode'),
        operator: get('operator'),
        from: get('from'),
        to: get('to'),
      },
    });
  }

  async function handleRowSubmit(e: FormEvent<HTMLFormElement>, leadId: string) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent = submitter?.value as
      | 'pass_complimentary'
      | 'offer_paid'
      | 'reassign'
      | 'close'
      | 'spam'
      | 'invalid'
      | undefined;
    if (!intent) return;

    const fd = new FormData(e.currentTarget);
    const operatorId = fd.get('operatorId')?.toString() || undefined;

    setBusyId(leadId);
    setFlash(null);
    setFlashErr(null);
    try {
      const res = await adminLeadAction({
        data: { id: leadId, intent, operatorId },
      });
      if (res.ok) {
        setFlash(res.flash);
        await router.invalidate();
      } else {
        setFlashErr(res.error);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <p className="mb-4 text-sm text-muted">
        Quotes stay held until you route them. First unlock per operator can be complimentary;
        after that offer paid unlock. Match requests can go to up to 3 operators.
      </p>

      {flash && (
        <p
          className="mb-4 border-2 border-brand-600 bg-brand-50 px-3 py-2 text-sm text-brand-800"
          role="status"
        >
          {flash}
        </p>
      )}
      {flashErr && (
        <p
          className="mb-4 border-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-800"
          role="alert"
        >
          {flashErr}
        </p>
      )}

      <form
        key={`${search.q}-${search.status}-${search.mode}-${search.operator}-${search.from}-${search.to}`}
        onSubmit={handleFilter}
        className="mb-6 flex flex-wrap items-end gap-3"
      >
        <div>
          <label className="label" htmlFor="q">
            Search
          </label>
          <input
            className="input w-48"
            id="q"
            name="q"
            defaultValue={search.q ?? ''}
            placeholder="Name, email, ZIP"
          />
        </div>
        <div>
          <label className="label" htmlFor="status">
            Status
          </label>
          <select className="input w-36" id="status" name="status" defaultValue={search.status ?? ''}>
            <option value="">All</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="mode">
            Mode
          </label>
          <select className="input w-32" id="mode" name="mode" defaultValue={search.mode ?? ''}>
            <option value="">All</option>
            {LEAD_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="operator">
            Operator
          </label>
          <select
            className="input min-w-[12rem]"
            id="operator"
            name="operator"
            defaultValue={search.operator ?? ''}
          >
            <option value="">All</option>
            {operatorOptions.map((op) => (
              <option key={op.id} value={op.id}>
                {op.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="from">
            From
          </label>
          <input className="input" id="from" name="from" type="date" defaultValue={search.from ?? ''} />
        </div>
        <div>
          <label className="label" htmlFor="to">
            To
          </label>
          <input className="input" id="to" name="to" type="date" defaultValue={search.to ?? ''} />
        </div>
        <button type="submit" className="btn-secondary text-xs">
          Filter
        </button>
        <a
          href={`/admin/leads/export${exportParams.toString() ? `?${exportParams.toString()}` : ''}`}
          className="btn-ghost text-xs"
        >
          Export CSV
        </a>
      </form>

      <div className="space-y-4">
        {rows.length === 0 ? (
          <p className="card p-8 text-center text-sm text-muted">No leads match these filters.</p>
        ) : (
          rows.map(
            ({
              lead,
              operatorName,
              operatorSlug,
              complimentaryRemaining,
              claimStatus,
              requestedName,
              requestedSlug,
            }) => (
              <article key={lead.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-ink">
                      <Link to="/admin/leads/$id" params={{ id: lead.id }}>
                        {lead.seekerName}
                      </Link>
                    </h2>
                    <p className="text-sm text-muted">
                      {lead.seekerEmail}
                      {lead.seekerPhone && <> · {lead.seekerPhone}</>}
                    </p>
                    <p className="mt-1 text-sm">
                      <span className="font-mono text-xs uppercase text-muted">{lead.mode}</span>
                      {' · '}Assigned:{' '}
                      {operatorSlug ? (
                        <Link to="/operator/$slug" params={{ slug: operatorSlug }}>
                          {operatorName}
                        </Link>
                      ) : (
                        operatorName || (lead.operatorId ?? 'unassigned')
                      )}
                      {typeof complimentaryRemaining === 'number' && (
                        <span className="text-muted"> · free left: {complimentaryRemaining}</span>
                      )}
                      {claimStatus && <span className="text-muted"> · claim: {claimStatus}</span>}
                    </p>
                    {(requestedName || requestedSlug) &&
                      lead.requestedOperatorId !== lead.operatorId && (
                        <p className="text-sm text-muted">
                          Originally requested:{' '}
                          {requestedSlug ? (
                            <Link to="/operator/$slug" params={{ slug: requestedSlug }}>
                              {requestedName}
                            </Link>
                          ) : (
                            requestedName
                          )}
                        </p>
                      )}
                    {lead.sourcePath && (
                      <p className="mt-1 font-mono text-[11px] text-muted">{lead.sourcePath}</p>
                    )}
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p>{formatDate(lead.createdAt)}</p>
                    <p className="mt-1 font-semibold uppercase text-ink">{lead.status}</p>
                    {lead.unlockMethod && (
                      <p className="mt-0.5 uppercase text-brand-700">{lead.unlockMethod}</p>
                    )}
                  </div>
                </div>
                <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted">Size</dt>
                    <dd>{lead.projectSize || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Material</dt>
                    <dd>{labelForMaterial(lead.material)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Location</dt>
                    <dd>{lead.addressOrZip || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Timeline</dt>
                    <dd>{lead.timeline || '—'}</dd>
                  </div>
                  {lead.notes && (
                    <div className="sm:col-span-2">
                      <dt className="text-muted">Notes</dt>
                      <dd>{lead.notes}</dd>
                    </div>
                  )}
                </dl>

                {lead.status !== 'unlocked' &&
                  lead.status !== 'closed' &&
                  lead.status !== 'spam' &&
                  lead.status !== 'invalid' && (
                    <form
                      onSubmit={(e) => handleRowSubmit(e, lead.id)}
                      className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4"
                    >
                      <div>
                        <label className="label" htmlFor={`op-${lead.id}`}>
                          Operator
                        </label>
                        <select
                          className="input min-w-[14rem]"
                          id={`op-${lead.id}`}
                          name="operatorId"
                          defaultValue={lead.operatorId ?? operatorOptions[0]?.id ?? ''}
                          required
                        >
                          {operatorOptions.map((op) => (
                            <option key={op.id} value={op.id}>
                              {op.name} (free:{op.complimentaryLeadsRemaining} · {op.claimStatus})
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="submit"
                        name="intent"
                        value="pass_complimentary"
                        disabled={busyId === lead.id}
                        className="btn-primary text-xs"
                      >
                        Pass complimentary
                      </button>
                      <button
                        type="submit"
                        name="intent"
                        value="offer_paid"
                        disabled={busyId === lead.id}
                        className="btn-secondary text-xs"
                      >
                        Offer paid
                      </button>
                      <button
                        type="submit"
                        name="intent"
                        value="reassign"
                        disabled={busyId === lead.id}
                        className="btn-ghost text-xs"
                      >
                        Reassign only
                      </button>
                      <button
                        type="submit"
                        name="intent"
                        value="close"
                        disabled={busyId === lead.id}
                        className="btn-ghost text-xs"
                      >
                        Close
                      </button>
                      <button
                        type="submit"
                        name="intent"
                        value="spam"
                        disabled={busyId === lead.id}
                        className="btn-ghost text-xs text-red-700"
                      >
                        Spam
                      </button>
                      <button
                        type="submit"
                        name="intent"
                        value="invalid"
                        disabled={busyId === lead.id}
                        className="btn-ghost text-xs"
                      >
                        Invalid
                      </button>
                    </form>
                  )}

                <p className="mt-3 text-xs">
                  <Link to="/admin/leads/$id" params={{ id: lead.id }}>
                    Open details →
                  </Link>
                </p>
              </article>
            ),
          )
        )}
      </div>
    </>
  );
}
