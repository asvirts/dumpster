import { useState, type FormEvent } from 'react';
import { createFileRoute, Link, notFound, useRouter } from '@tanstack/react-router';
import { LEAD_STATUSES, MAX_MATCH_OFFERS, type LeadStatus } from '../../lib/constants';
import { formatDate } from '../../lib/geo';
import {
  labelForBudget,
  labelForContact,
  labelForHowFound,
  labelForMaterial,
} from '../../lib/lead-fields';
import { adminLeadAction, getAdminLeadDetail } from '../../server/admin';

export const Route = createFileRoute('/admin/leads/$id')({
  loader: async ({ params }) => {
    const data = await getAdminLeadDetail({ data: { id: params.id } });
    if (!data) throw notFound();
    return data;
  },
  component: AdminLeadDetailPage,
});

function AdminLeadDetailPage() {
  const { lead, assigned, requested, group, operatorOptions } = Route.useLoaderData();
  const router = useRouter();
  const [flash, setFlash] = useState<string | null>(null);
  const [flashErr, setFlashErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canRoute =
    lead.status !== 'unlocked' &&
    lead.status !== 'closed' &&
    lead.status !== 'spam' &&
    lead.status !== 'invalid';
  const groupAssigned = group.filter((g) => g.operatorId).length;

  async function runAction(payload: {
    intent:
      | 'close'
      | 'spam'
      | 'invalid'
      | 'pass_complimentary'
      | 'offer_paid'
      | 'status'
      | 'notes'
      | 'resend';
    operatorId?: string;
    status?: LeadStatus;
    adminNotes?: string;
  }) {
    setBusy(true);
    setFlash(null);
    setFlashErr(null);
    try {
      const res = await adminLeadAction({ data: { id: lead.id, ...payload } });
      if (res.ok) {
        setFlash(res.flash);
        await router.invalidate();
      } else {
        setFlashErr(res.error);
      }
    } finally {
      setBusy(false);
    }
  }

  function handleNotesSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    void runAction({ intent: 'notes', adminNotes: fd.get('adminNotes')?.toString() ?? '' });
  }

  function handleRouteSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent = submitter?.value === 'pass_complimentary' ? 'pass_complimentary' : 'offer_paid';
    const fd = new FormData(e.currentTarget);
    const operatorId = fd.get('operatorId')?.toString();
    if (operatorId) void runAction({ intent, operatorId });
  }

  function handleStatusSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent = (submitter?.value ?? 'status') as 'status' | 'close' | 'spam' | 'invalid';
    const fd = new FormData(e.currentTarget);
    const status = fd.get('status')?.toString() as LeadStatus | undefined;
    void runAction({ intent, status });
  }

  return (
    <>
      <p className="mb-4 text-sm">
        <Link to="/admin/leads">← All leads</Link>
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

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <article className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-muted">
                  {lead.mode} · {lead.id}
                </p>
                <h2 className="mt-1 text-xl font-bold text-ink">{lead.seekerName}</h2>
                <p className="text-sm text-muted">
                  <a href={`mailto:${lead.seekerEmail}`}>{lead.seekerEmail}</a>
                  {lead.seekerPhone && (
                    <>
                      {' · '}
                      <a href={`tel:${lead.seekerPhone}`}>{lead.seekerPhone}</a>
                    </>
                  )}
                </p>
              </div>
              <div className="text-right text-xs text-muted">
                <p>{formatDate(lead.createdAt)}</p>
                <p className="mt-1 font-semibold uppercase text-ink">{lead.status}</p>
                {lead.unlockMethod && (
                  <p className="uppercase text-brand-700">{lead.unlockMethod}</p>
                )}
              </div>
            </div>

            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Preferred contact</dt>
                <dd>{labelForContact(lead.preferredContact)}</dd>
              </div>
              <div>
                <dt className="text-muted">Location</dt>
                <dd>{lead.addressOrZip || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted">Size</dt>
                <dd>{lead.projectSize || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted">Material</dt>
                <dd>{labelForMaterial(lead.material)}</dd>
              </div>
              <div>
                <dt className="text-muted">Timeline</dt>
                <dd>{lead.timeline || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted">Budget</dt>
                <dd>{labelForBudget(lead.budgetRange)}</dd>
              </div>
              <div>
                <dt className="text-muted">How found</dt>
                <dd>{labelForHowFound(lead.howFound)}</dd>
              </div>
              <div>
                <dt className="text-muted">Price</dt>
                <dd>
                  {lead.priceCents != null ? `$${(lead.priceCents / 100).toFixed(2)}` : 'Default'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted">Notes</dt>
                <dd>{lead.notes || '—'}</dd>
              </div>
            </dl>
          </article>

          <article className="card p-5">
            <h3 className="font-bold text-ink">Attribution</h3>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Source path</dt>
                <dd className="break-all font-mono text-xs">{lead.sourcePath || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted">Referrer</dt>
                <dd className="break-all font-mono text-xs">{lead.referrer || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted">UTM</dt>
                <dd className="font-mono text-xs">
                  {[
                    lead.utmSource,
                    lead.utmMedium,
                    lead.utmCampaign,
                    lead.utmContent,
                    lead.utmTerm,
                  ]
                    .filter(Boolean)
                    .join(' / ') || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Group</dt>
                <dd className="font-mono text-xs">{lead.groupId || lead.id}</dd>
              </div>
            </dl>
          </article>

          {group.length > 1 && (
            <article className="card p-5">
              <h3 className="font-bold text-ink">
                Group ({groupAssigned}/{MAX_MATCH_OFFERS} assigned)
              </h3>
              <ul className="mt-3 divide-y divide-border text-sm">
                {group.map((g) => (
                  <li key={g.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <Link to="/admin/leads/$id" params={{ id: g.id }}>
                      {g.id === lead.id ? 'This row' : g.id}
                    </Link>
                    <span className="text-muted">
                      {g.status}
                      {g.operatorId ? ` · ${g.operatorId}` : ' · unassigned'}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          )}

          <form onSubmit={handleNotesSubmit} className="card space-y-3 p-5">
            <label className="label" htmlFor="adminNotes">
              Internal notes
            </label>
            <textarea
              key={lead.adminNotes ?? ''}
              className="input min-h-[100px]"
              id="adminNotes"
              name="adminNotes"
              rows={4}
              defaultValue={lead.adminNotes ?? ''}
            />
            <button type="submit" disabled={busy} className="btn-secondary text-xs">
              Save notes
            </button>
          </form>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h3 className="font-bold text-ink">Routing</h3>
            <p className="mt-2 text-sm text-muted">
              Assigned:{' '}
              {assigned ? (
                <Link to="/admin/operators/$id" params={{ id: assigned.id }}>
                  {assigned.name}
                </Link>
              ) : (
                'unassigned'
              )}
            </p>
            {requested && requested.id !== assigned?.id && (
              <p className="text-sm text-muted">
                Requested:{' '}
                <Link to="/admin/operators/$id" params={{ id: requested.id }}>
                  {requested.name}
                </Link>
              </p>
            )}
            {lead.mode === 'match' && (
              <p className="mt-2 text-xs text-muted">
                Match group: {groupAssigned} of {MAX_MATCH_OFFERS} operators. Additional offers
                clone this request.
              </p>
            )}

            {canRoute && (
              <form onSubmit={handleRouteSubmit} className="mt-4 space-y-3">
                <div>
                  <label className="label" htmlFor="operatorId">
                    Operator
                  </label>
                  <select
                    className="input"
                    id="operatorId"
                    name="operatorId"
                    defaultValue={lead.operatorId ?? operatorOptions[0]?.id ?? ''}
                    required
                  >
                    {operatorOptions.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.name} (free:{op.complimentaryLeadsRemaining}
                        {op.email ? '' : ' · no email'})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    name="intent"
                    value="offer_paid"
                    disabled={busy}
                    className="btn-secondary text-xs"
                  >
                    Offer paid
                  </button>
                  <button
                    type="submit"
                    name="intent"
                    value="pass_complimentary"
                    disabled={busy}
                    className="btn-primary text-xs"
                  >
                    Pass complimentary
                  </button>
                </div>
              </form>
            )}

            {lead.status === 'offered' && (
              <div className="mt-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction({ intent: 'resend' })}
                  className="btn-ghost text-xs"
                >
                  Resend offer email
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleStatusSubmit} className="card space-y-3 p-5">
            <label className="label" htmlFor="status">
              Status
            </label>
            <select
              key={lead.status}
              className="input"
              id="status"
              name="status"
              defaultValue={lead.status}
            >
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                name="intent"
                value="status"
                disabled={busy}
                className="btn-secondary text-xs"
              >
                Update status
              </button>
              <button
                type="submit"
                name="intent"
                value="close"
                disabled={busy}
                className="btn-ghost text-xs"
              >
                Close
              </button>
              <button
                type="submit"
                name="intent"
                value="spam"
                disabled={busy}
                className="btn-ghost text-xs text-red-700"
              >
                Spam
              </button>
              <button
                type="submit"
                name="intent"
                value="invalid"
                disabled={busy}
                className="btn-ghost text-xs"
              >
                Invalid
              </button>
            </div>
          </form>
        </aside>
      </div>
    </>
  );
}
