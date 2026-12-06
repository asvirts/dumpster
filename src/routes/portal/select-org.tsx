import { useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { safeReturnTo } from '../../lib/auth-paths';
import { getPortalOrgs, portalCreateOrg, portalSelectOrg } from '../../server/portal';

export const Route = createFileRoute('/portal/select-org')({
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({
    returnTo: typeof search.returnTo === 'string' ? search.returnTo : undefined,
  }),
  loader: async () => getPortalOrgs(),
  component: PortalSelectOrgPage,
});

function PortalSelectOrgPage() {
  const { orgs, currentOrgId } = Route.useLoaderData();
  const search = Route.useSearch();
  const returnTo = safeReturnTo(search.returnTo, '/portal');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSelect(organizationId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await portalSelectOrg({ data: { organizationId } });
      if (!res.ok) setError(res.error);
      else window.location.href = returnTo;
    } finally {
      setBusy(false);
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await portalCreateOrg({ data: { name } });
      if (!res.ok) setError(res.error);
      else window.location.href = returnTo;
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted">
        Operator accounts are company organizations. Create or select one to continue.
      </p>
      {error && (
        <p className="mb-4 border-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-bold text-ink">Your companies</h2>
          {orgs.length === 0 ? (
            <p className="text-sm text-muted">You don’t belong to a company yet.</p>
          ) : (
            <ul className="space-y-2">
              {orgs.map((org) => (
                <li key={org.id} className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-ink">
                    {org.name}
                    {org.id === currentOrgId && (
                      <span className="ml-2 text-xs text-muted">(current)</span>
                    )}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSelect(org.id)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Use
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-bold text-ink">Create company</h2>
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="label" htmlFor="org-name">
                Company name
              </label>
              <input
                className="input"
                id="org-name"
                name="name"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <button type="submit" disabled={busy} className="btn-primary text-xs">
              Create and continue
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
