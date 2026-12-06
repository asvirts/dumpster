import { useState, type FormEvent } from 'react';
import { createFileRoute, Link, notFound, useNavigate, useRouter } from '@tanstack/react-router';
import { OperatorForm, type OperatorFormValues } from '../../components/admin/OperatorForm';
import { formatDate } from '../../lib/geo';
import { adminUpdateOperator, getAdminOperatorDetail } from '../../server/admin';

export const Route = createFileRoute('/admin/operators/$id')({
  validateSearch: (search: Record<string, unknown>): { saved?: string } => ({
    saved: typeof search.saved === 'string' ? search.saved : undefined,
  }),
  loader: async ({ params }) => {
    const data = await getAdminOperatorDetail({ data: { id: params.id } });
    if (!data) throw notFound();
    return data;
  },
  component: AdminEditOperatorPage,
});

function AdminEditOperatorPage() {
  const { operator: op, sizes, materials, cityIds, allCities } = Route.useLoaderData();
  const { saved } = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const [quickNotes, setQuickNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [localSaved, setLocalSaved] = useState(false);

  async function handleSave(values: OperatorFormValues) {
    setError(null);
    setLocalSaved(false);
    const res = await adminUpdateOperator({
      data: { intent: 'save', id: op.id, data: values },
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setLocalSaved(true);
    await router.invalidate();
  }

  async function handleQuickVerify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    await adminUpdateOperator({
      data: { intent: 'verify', id: op.id, quickNotes: quickNotes.trim() || undefined },
    });
    setQuickNotes('');
    await router.invalidate();
  }

  async function handleQuickReject() {
    setError(null);
    await adminUpdateOperator({ data: { intent: 'reject', id: op.id } });
    await router.invalidate();
  }

  async function handleDelete() {
    if (!window.confirm('Delete this operator permanently?')) return;
    await adminUpdateOperator({ data: { intent: 'delete', id: op.id } });
    navigate({ to: '/admin/operators' });
  }

  return (
    <>
      {(saved === '1' || localSaved) && (
        <p className="mb-4 rounded-lg bg-brand-50 px-4 py-2 text-sm text-brand-900" role="status">
          Saved.
        </p>
      )}

      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-white p-4">
        <div className="flex-1 text-sm text-muted">
          Status: <strong className="text-ink">{op.verificationStatus}</strong>
          {op.lastVerifiedAt && (
            <>
              {' '}
              · Verified {formatDate(op.lastVerifiedAt)} by {op.verifiedBy}
            </>
          )}
          {op.isPublished ? ' · Published' : ' · Not published'}
          {op.isDemo && ' · Demo seed data'}
        </div>
        {op.verificationStatus !== 'verified' && (
          <form onSubmit={handleQuickVerify} className="flex flex-wrap items-center gap-2">
            <input
              className="input w-48"
              name="quickNotes"
              value={quickNotes}
              onChange={(e) => setQuickNotes(e.target.value)}
              placeholder="Verification notes"
            />
            <button type="submit" className="btn-primary">
              Mark verified
            </button>
          </form>
        )}
        {op.verificationStatus !== 'rejected' && (
          <button
            type="button"
            onClick={handleQuickReject}
            className="btn-secondary text-red-700"
          >
            Reject
          </button>
        )}
        {op.isPublished && (
          <Link
            to="/operator/$slug"
            params={{ slug: op.slug }}
            className="btn-ghost text-sm"
            target="_blank"
          >
            View public →
          </Link>
        )}
      </div>

      <OperatorForm
        key={`${op.id}-${op.updatedAt}`}
        operator={op}
        sizes={sizes}
        materials={materials}
        cityIds={cityIds}
        cities={allCities}
        onSubmit={handleSave}
        error={error}
      />

      <div className="mt-10 border-t border-border pt-6">
        <button
          type="button"
          onClick={handleDelete}
          className="text-sm font-medium text-red-700 hover:underline"
        >
          Delete operator
        </button>
      </div>
    </>
  );
}
