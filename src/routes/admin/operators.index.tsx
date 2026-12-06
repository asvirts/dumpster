import { type FormEvent } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { formatDate } from '../../lib/geo';
import { getAdminOperators } from '../../server/admin';

type AdminOperatorsSearch = {
  status?: string;
  q?: string;
};

export const Route = createFileRoute('/admin/operators/')({
  validateSearch: (search: Record<string, unknown>): AdminOperatorsSearch => ({
    status: typeof search.status === 'string' && search.status ? search.status : undefined,
    q: typeof search.q === 'string' && search.q ? search.q : undefined,
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => getAdminOperators({ data: deps }),
  component: AdminOperatorsPage,
});

function AdminOperatorsPage() {
  const { rows } = Route.useLoaderData();
  const { status = '', q = '' } = Route.useSearch();
  const navigate = useNavigate();

  function handleFilter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    navigate({
      to: '/admin/operators',
      search: {
        q: fd.get('q')?.toString().trim() || undefined,
        status: fd.get('status')?.toString() || undefined,
      },
    });
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <form key={`${q}-${status}`} onSubmit={handleFilter} className="flex flex-wrap gap-2">
          <input className="input w-48" name="q" defaultValue={q} placeholder="Search name…" />
          <select className="input w-40" name="status" defaultValue={status}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          <button className="btn-secondary" type="submit">
            Filter
          </button>
        </form>
        <Link to="/admin/operators/new" className="btn-primary">
          Add operator
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-border bg-surface text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Published</th>
              <th className="px-4 py-3">Score</th>
              <th className="px-4 py-3">Last verified</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((op) => (
              <tr key={op.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-ink">{op.name}</p>
                  <p className="text-xs text-muted">
                    {[op.hqCity, op.hqState].filter(Boolean).join(', ')}
                    {op.isBroker ? ' · broker' : ''}
                    {op.isDemo ? ' · demo' : ''}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={[
                      'badge',
                      op.verificationStatus === 'verified' ? 'badge-verified' : '',
                      op.verificationStatus === 'pending' ? 'bg-amber-100 text-amber-900' : '',
                      op.verificationStatus === 'rejected' ? 'bg-red-100 text-red-800' : '',
                    ].join(' ')}
                  >
                    {op.verificationStatus}
                  </span>
                </td>
                <td className="px-4 py-3">{op.isPublished ? 'Yes' : 'No'}</td>
                <td className="px-4 py-3">{op.qualityScore ?? '—'}</td>
                <td className="px-4 py-3 text-muted">{formatDate(op.lastVerifiedAt) || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to="/admin/operators/$id"
                    params={{ id: op.id }}
                    className="font-medium"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="p-8 text-center text-sm text-muted">No operators found.</p>
        )}
      </div>
    </>
  );
}
