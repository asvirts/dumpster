import { useState, type FormEvent } from 'react';
import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { formatDate } from '../../lib/geo';
import { adminDecideClaim, getAdminClaims } from '../../server/admin';

export const Route = createFileRoute('/admin/claims')({
  loader: async () => getAdminClaims(),
  component: AdminClaimsPage,
});

function AdminClaimsPage() {
  const { pendingClaims } = Route.useLoaderData();
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleAction(
    e: FormEvent<HTMLFormElement>,
    id: string,
    intent: 'approve' | 'reject',
  ) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const notes = form.get('notes')?.toString() || undefined;
    setBusyId(id);
    try {
      await adminDecideClaim({ data: { id, intent, notes } });
      await router.invalidate();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted">
        Review pending operator listing ownership claims.
      </p>

      <div className="space-y-4">
        {pendingClaims.length === 0 ? (
          <p className="card p-8 text-center text-sm text-muted">No pending claims.</p>
        ) : (
          pendingClaims.map((op) => (
            <article key={op.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold text-ink">
                    <Link to="/admin/operators/$id" params={{ id: op.id }}>
                      {op.name}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted">
                    {op.email || 'No email'} · {op.phone || 'No phone'}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Requested {op.claimRequestedAt ? formatDate(op.claimRequestedAt) : '—'}
                    {op.claimRequestedByEmail && <> · {op.claimRequestedByEmail}</>}
                    {op.claimRequestedByUserId && <> · user {op.claimRequestedByUserId}</>}
                  </p>
                  {op.orgId && (
                    <p className="mt-1 font-mono text-xs text-muted">org: {op.orgId}</p>
                  )}
                  {op.claimMessage && <p className="mt-2 text-sm">{op.claimMessage}</p>}
                </div>
                <Link
                  to="/operator/$slug"
                  params={{ slug: op.slug }}
                  className="text-xs text-brand-700"
                >
                  Public profile →
                </Link>
              </div>
              <form
                onSubmit={(e) => {
                  const submitter = (e.nativeEvent as SubmitEvent)
                    .submitter as HTMLButtonElement | null;
                  const intent = submitter?.value === 'reject' ? 'reject' : 'approve';
                  void handleAction(e, op.id, intent);
                }}
                className="mt-4 flex flex-wrap items-end gap-2"
              >
                <div className="min-w-[12rem] flex-1">
                  <label className="label" htmlFor={`notes-${op.id}`}>
                    Reject notes (optional)
                  </label>
                  <input className="input" id={`notes-${op.id}`} name="notes" />
                </div>
                <button
                  type="submit"
                  name="intent"
                  value="approve"
                  disabled={busyId === op.id}
                  className="btn-primary text-xs"
                >
                  Approve
                </button>
                <button
                  type="submit"
                  name="intent"
                  value="reject"
                  disabled={busyId === op.id}
                  className="btn-secondary text-xs"
                >
                  Reject
                </button>
              </form>
            </article>
          ))
        )}
      </div>
    </>
  );
}
