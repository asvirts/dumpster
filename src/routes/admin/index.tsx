import { createFileRoute, Link } from '@tanstack/react-router';
import { getAdminDashboard } from '../../server/admin';

export const Route = createFileRoute('/admin/')({
  loader: async () => getAdminDashboard(),
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const { counts, pendingList } = Route.useLoaderData();

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="card p-5">
          <p className="text-sm text-muted">Pending verification</p>
          <p className="mt-1 text-3xl font-bold text-amber-700">{counts.pending}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">Verified</p>
          <p className="mt-1 text-3xl font-bold text-brand-700">{counts.verified}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">Published</p>
          <p className="mt-1 text-3xl font-bold text-ink">{counts.published}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">New leads</p>
          <p className="mt-1 text-3xl font-bold text-sky-700">{counts.newLeads}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">Pending claims</p>
          <p className="mt-1 text-3xl font-bold text-violet-700">{counts.pendingClaims}</p>
        </div>
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-ink">Verification queue</h2>
          <Link
            to="/admin/operators"
            search={{ status: 'pending' }}
            className="text-sm font-medium"
          >
            View all
          </Link>
        </div>
        {pendingList.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No pending operators. Nice work.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-white">
            {pendingList.map((op) => (
              <li key={op.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <Link
                    to="/admin/operators/$id"
                    params={{ id: op.id }}
                    className="font-semibold text-ink no-underline hover:text-brand-700"
                  >
                    {op.name}
                  </Link>
                  <p className="text-xs text-muted">
                    {[op.hqCity, op.hqState].filter(Boolean).join(', ') || 'No HQ'} ·{' '}
                    {op.phone || 'No phone'}
                  </p>
                </div>
                <Link
                  to="/admin/operators/$id"
                  params={{ id: op.id }}
                  className="btn-secondary text-xs"
                >
                  Review
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-ink">Claims queue</h2>
          <Link to="/admin/claims" className="text-sm font-medium">
            View all
          </Link>
        </div>
        <p className="mt-2 text-sm text-muted">
          {counts.pendingClaims === 0
            ? 'No pending listing claims.'
            : `${counts.pendingClaims} operator(s) waiting for claim approval.`}
        </p>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/admin/operators/new" className="btn-primary">
          Add operator
        </Link>
        <Link to="/admin/import" className="btn-secondary">
          CSV import
        </Link>
        <Link to="/admin/leads" className="btn-secondary">
          Leads inbox
        </Link>
        <Link to="/admin/claims" className="btn-secondary">
          Claims queue
        </Link>
      </div>
    </>
  );
}
