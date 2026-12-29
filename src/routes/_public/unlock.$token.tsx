import { createFileRoute, notFound } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { BRAND } from '../../lib/constants';
import { formatDate, formatPhone } from '../../lib/geo';
import { getUnlockPage } from '../../server/leads';

type UnlockSearch = { session_id?: string; error?: string };

export const Route = createFileRoute('/_public/unlock/$token')({
  validateSearch: (search: Record<string, unknown>): UnlockSearch => ({
    session_id: typeof search.session_id === 'string' ? search.session_id : undefined,
    error: search.error ? '1' : undefined,
  }),
  loaderDeps: ({ search }) => ({ sessionId: search.session_id }),
  loader: async ({ params, deps }) => {
    const data = await getUnlockPage({ data: { token: params.token, sessionId: deps.sessionId } });
    if (!data) throw notFound();
    return data;
  },
  // The link is the operator's key to the lead: keep it out of caches, search and referrers.
  headers: () => ({
    'Cache-Control': 'private, no-store',
    // Not `no-referrer`: that sends `Origin: null` with the pay form, which checkout refuses.
    'Referrer-Policy': 'strict-origin',
    'X-Robots-Tag': 'noindex, nofollow',
  }),
  head: () => ({
    meta: [
      { title: `Dumpster request · ${BRAND.name}` },
      { name: 'robots', content: 'noindex, nofollow' },
      { name: 'referrer', content: 'strict-origin' },
    ],
  }),
  component: UnlockPage,
});

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-2 border-charcoal-900 bg-white p-6">
      <h2 className="font-display text-xl uppercase tracking-tight text-ink">{title}</h2>
      {children}
    </section>
  );
}

function UnlockPage() {
  const p = Route.useLoaderData();
  const { token } = Route.useParams();
  const { error, session_id: sessionId } = Route.useSearch();

  return (
    <div className="container-page max-w-3xl space-y-6 py-10">
      <header>
        <p className="eyebrow text-brand-700">For {p.operatorName}</p>
        <h1 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
          Dumpster request in {p.where}
        </h1>
        <p className="mt-2 text-sm text-muted">Requested {formatDate(p.requestedAt)}</p>
      </header>

      {error && p.state === 'open' && (
        <p role="alert" className="border-2 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800">
          We couldn’t open the payment page. You weren’t charged. Please try again in a minute.
        </p>
      )}

      <Panel title="The job">
        <dl className="grid gap-2">
          {p.details.map((d) => (
            <div key={d.label} className="flex gap-2">
              <dt className="font-semibold">{d.label}:</dt>
              <dd>{d.value}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      {p.state === 'open' && (
        <Panel title="Get the customer’s contact details">
          <p>
            The first hauler to unlock this request gets the customer’s name, phone and email, and
            nobody else does. It’s a one-time {p.price}: no account, no subscription. If another
            hauler unlocks it first, we refund you in full.
          </p>
          <form method="post" action="/api/unlock/checkout">
            <input type="hidden" name="token" value={token} />
            <button type="submit" className="btn-primary">
              Unlock for {p.price}
            </button>
          </form>
        </Panel>
      )}

      {p.state === 'processing' && (
        <Panel title="Confirming your payment">
          <p>
            This usually takes a few seconds. Refresh the page to see the customer’s details. We’ll
            email them to you too.
          </p>
          <a href={`/unlock/${token}?session_id=${encodeURIComponent(sessionId ?? '')}`} className="btn-primary">
            Refresh
          </a>
        </Panel>
      )}

      {p.state === 'yours' && p.contact && (
        <Panel title="This request is yours">
          <ul className="space-y-1 text-lg">
            <li className="font-bold">{p.contact.name}</li>
            <li>
              <a href={`tel:+1${p.contact.phone}`}>{formatPhone(p.contact.phone)}</a>
            </li>
            <li>
              <a href={`mailto:${p.contact.email}`}>{p.contact.email}</a>
            </li>
          </ul>
          {p.contact.notes && <p className="whitespace-pre-line">“{p.contact.notes}”</p>}
          <p>We’ve emailed these details to you too. People usually book whoever calls first.</p>
        </Panel>
      )}

      {p.state === 'taken' && (
        <Panel title="Another hauler got this one">
          <p>If you paid, you’ll get a full refund. We’ll email you when the next request comes in near you.</p>
        </Panel>
      )}

      {p.state === 'closed' && (
        <Panel title="This request is closed">
          <p>It’s no longer available. We’ll email you when the next one comes in near you.</p>
        </Panel>
      )}

      {p.state === 'refunded' && (
        <Panel title="Refunded">
          <p>
            This request was taken or closed just before your payment arrived, so we refunded your{' '}
            {p.price} in full. It should show on your card in 5 to 10 days.
          </p>
        </Panel>
      )}

      <div id="stop" className="text-sm text-muted">
        {p.optedOut ? (
          <p>We won’t email {p.operatorName} any more requests.</p>
        ) : (
          <form method="post" action="/api/unsubscribe">
            <input type="hidden" name="token" value={token} />
            Don’t want these emails?{' '}
            <button type="submit" className="cursor-pointer underline hover:text-brand-700">
              Stop sending me requests
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
