import { useState, type FormEvent } from 'react';
import { createFileRoute, Link, redirect, useRouter } from '@tanstack/react-router';
import { formatDate } from '../../lib/geo';
import { labelForContact, labelForMaterial } from '../../lib/lead-fields';
import { formatUsdFromCents } from '../../lib/paid-unlock';
import {
  getPortalLeads,
  portalCreateCheckout,
  portalSaveAutobuy,
  portalSaveNotifyEmail,
  portalUnlockComplimentary,
} from '../../server/portal';

type PortalLeadsSearch = {
  session_id?: string;
  ok?: string;
  err?: string;
  canceled?: string;
};

export const Route = createFileRoute('/portal/leads')({
  validateSearch: (search: Record<string, unknown>): PortalLeadsSearch => ({
    session_id: typeof search.session_id === 'string' ? search.session_id : undefined,
    ok: typeof search.ok === 'string' ? search.ok : undefined,
    err: typeof search.err === 'string' ? search.err : undefined,
    canceled: typeof search.canceled === 'string' ? search.canceled : undefined,
  }),
  loaderDeps: ({ search }) => ({ sessionId: search.session_id }),
  loader: async ({ deps }) => {
    const data = await getPortalLeads({ data: { sessionId: deps.sessionId } });
    if (data.fulfillStatus === 'processing') {
      throw redirect({ to: '/portal/leads', search: { ok: 'processing' } });
    }
    if (data.fulfillStatus === 'unlocked') {
      throw redirect({ to: '/portal/leads', search: { ok: 'unlocked' } });
    }
    if (data.fulfillStatus === 'error') {
      throw redirect({
        to: '/portal/leads',
        search: { err: data.fulfillError ?? 'Checkout error' },
      });
    }
    if (data.fulfillStatus === 'clear') {
      throw redirect({ to: '/portal/leads', search: {} });
    }
    return data;
  },
  component: PortalLeadsPage,
});

function PortalLeadsPage() {
  const { operator, rows, defaultPriceCents, exclusivePriceCents, autoBuysCount, notifyEmail } =
    Route.useLoaderData();
  const { ok, err, canceled } = Route.useSearch();
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localOk, setLocalOk] = useState<string | null>(null);

  if (!operator) {
    return (
      <p className="card p-6 text-sm text-muted">
        Claim and get approval for a listing before unlocking leads.{' '}
        <Link to="/portal">Back to overview</Link>
      </p>
    );
  }

  const sharedLabel = formatUsdFromCents(defaultPriceCents);
  const exclusiveLabel = formatUsdFromCents(exclusivePriceCents);

  async function handleNotifyEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusyId('notify');
    setLocalError(null);
    setLocalOk(null);
    try {
      const res = await portalSaveNotifyEmail({
        data: { leadNotifyEmail: fd.get('leadNotifyEmail')?.toString() ?? '' },
      });
      if (!res.ok) setLocalError(res.error);
      else {
        setLocalOk('Lead notification email saved.');
        await router.invalidate();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleAutobuy(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const enabled = fd.get('enabled') === '1';
    const cap = Number(fd.get('cap') ?? operator!.autoUnlockWeeklyCap);
    setBusyId('autobuy');
    setLocalError(null);
    setLocalOk(null);
    try {
      const res = await portalSaveAutobuy({ data: { enabled, cap } });
      if (!res.ok) setLocalError(res.error);
      else {
        setLocalOk(res.enabled ? 'Auto-buy enabled.' : 'Auto-buy turned off.');
        await router.invalidate();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleComplimentary(leadId: string) {
    setBusyId(leadId);
    setLocalError(null);
    setLocalOk(null);
    try {
      const res = await portalUnlockComplimentary({ data: { leadId } });
      if (!res.ok) setLocalError(res.error);
      else {
        setLocalOk('Lead unlocked.');
        await router.invalidate();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleCheckout(leadId: string) {
    setBusyId(leadId);
    setLocalError(null);
    try {
      const res = await portalCreateCheckout({ data: { leadId } });
      if (!res.ok) setLocalError(res.error);
      else window.location.href = res.url;
    } finally {
      setBusyId(null);
    }
  }

  const effectiveErr = localError ?? err;

  return (
    <>
      <p className="mb-4 text-sm text-muted">
        Offered leads hide contact details until unlocked. You have{' '}
        <strong>{operator.complimentaryLeadsRemaining}</strong> complimentary unlock
        {operator.complimentaryLeadsRemaining === 1 ? '' : 's'} left; after that shared leads cost{' '}
        {sharedLabel} and exclusive direct quotes cost {exclusiveLabel}.
      </p>

      {(localOk || ok === 'unlocked') && (
        <p className="mb-4 border-2 border-brand-600 bg-brand-50 px-3 py-2 text-sm text-brand-800">
          {localOk ?? 'Lead unlocked.'}
        </p>
      )}
      {ok === 'processing' && (
        <p className="mb-4 border-2 border-amber-500 bg-amber-50 px-3 py-2 text-sm">
          Payment received. Contact details appear once the payment fully clears.
        </p>
      )}
      {canceled && (
        <p className="mb-4 border-2 border-amber-500 bg-amber-50 px-3 py-2 text-sm">
          Checkout canceled.
        </p>
      )}
      {effectiveErr && (
        <p className="mb-4 border-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-800">
          {effectiveErr}
        </p>
      )}

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <form onSubmit={handleNotifyEmail} className="card space-y-3 p-5">
          <h2 className="font-bold text-ink">Lead notifications</h2>
          <p className="text-xs text-muted">
            Currently sending to: <strong>{notifyEmail ?? 'none'}</strong>
          </p>
          <div>
            <label className="label" htmlFor="leadNotifyEmail">
              Notification email (blank uses listing email)
            </label>
            <input
              className="input"
              id="leadNotifyEmail"
              name="leadNotifyEmail"
              type="email"
              defaultValue={operator.leadNotifyEmail ?? ''}
              placeholder={operator.email ?? 'dispatch@example.com'}
            />
          </div>
          <button type="submit" disabled={busyId === 'notify'} className="btn-secondary text-xs">
            Save email
          </button>
        </form>

        <form onSubmit={handleAutobuy} className="card space-y-3 p-5">
          <h2 className="font-bold text-ink">Auto-buy leads</h2>
          <p className="text-xs text-muted">
            {operator.stripePaymentMethodLabel
              ? `Saved card: ${operator.stripePaymentMethodLabel} · ${autoBuysCount}/${operator.autoUnlockWeeklyCap} used this week`
              : 'Buy one lead with a card first to save a payment method for instant auto-buy.'}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="enabled"
                value="1"
                defaultChecked={operator.autoUnlockEnabled}
                disabled={!operator.stripePaymentMethodId}
              />
              Enable auto-buy
            </label>
            <div>
              <label className="label" htmlFor="cap">
                Weekly cap
              </label>
              <input
                className="input w-24"
                id="cap"
                name="cap"
                type="number"
                min={1}
                max={100}
                defaultValue={operator.autoUnlockWeeklyCap}
              />
            </div>
            <button
              type="submit"
              disabled={busyId === 'autobuy'}
              className="btn-secondary text-xs"
            >
              Save auto-buy
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-4">
        {rows.length === 0 ? (
          <p className="card p-8 text-center text-sm text-muted">No leads assigned yet.</p>
        ) : (
          rows.map((lead) => {
            const leadPrice =
              lead.priceCents && lead.priceCents > 0 ? lead.priceCents : defaultPriceCents;
            return (
              <article key={lead.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-ink">
                      {lead.status === 'unlocked' ? lead.seekerName : 'Lead available'}
                    </h2>
                    {lead.status === 'unlocked' ? (
                      <p className="text-sm text-muted">
                        {lead.seekerEmail}
                        {lead.seekerPhone && <> · {lead.seekerPhone}</>}
                      </p>
                    ) : lead.status === 'offered' ? (
                      <p className="text-sm text-muted">
                        Contact details unlock after complimentary or paid unlock.
                      </p>
                    ) : (
                      <p className="text-sm text-muted">Status: {lead.status}</p>
                    )}
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p>{formatDate(lead.createdAt)}</p>
                    <p className="mt-1 font-semibold uppercase text-ink">{lead.status}</p>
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
                  {lead.status === 'unlocked' && (
                    <div>
                      <dt className="text-muted">Preferred contact</dt>
                      <dd>{labelForContact(lead.preferredContact)}</dd>
                    </div>
                  )}
                  {lead.status === 'unlocked' && lead.notes && (
                    <div className="sm:col-span-2">
                      <dt className="text-muted">Notes</dt>
                      <dd>{lead.notes}</dd>
                    </div>
                  )}
                </dl>
                {lead.status === 'offered' && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {operator.complimentaryLeadsRemaining > 0 ? (
                      <button
                        type="button"
                        disabled={busyId === lead.id}
                        onClick={() => handleComplimentary(lead.id)}
                        className="btn-primary text-xs"
                      >
                        {busyId === lead.id ? 'Unlocking…' : 'Unlock free teaser'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === lead.id}
                        onClick={() => handleCheckout(lead.id)}
                        className="btn-primary text-xs"
                      >
                        {busyId === lead.id
                          ? 'Redirecting…'
                          : `Unlock for ${formatUsdFromCents(leadPrice)}`}
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </>
  );
}
