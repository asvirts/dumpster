import { createFileRoute, Link, Outlet, useRouterState } from '@tanstack/react-router';
import { BRAND } from '../lib/constants';
import { getAdminSession } from '../server/admin';

const NAV = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/operators', label: 'Operators' },
  { href: '/admin/leads', label: 'Leads' },
  { href: '/admin/autopilot', label: 'Autopilot' },
  { href: '/admin/replies', label: 'Replies' },
  { href: '/admin/claims', label: 'Claims' },
  { href: '/admin/import', label: 'Import' },
  { href: '/admin/cities', label: 'Cities' },
] as const;

export const Route = createFileRoute('/admin')({
  loader: async () => getAdminSession(),
  head: () => ({
    meta: [
      { title: `Admin · ${BRAND.name}` },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const { adminEmail } = Route.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const heading =
    pathname.startsWith('/admin/operators/new')
      ? 'Add operator'
      : pathname.startsWith('/admin/operators/')
        ? 'Edit operator'
        : pathname.startsWith('/admin/operators')
          ? 'Operators'
          : pathname.startsWith('/admin/leads/')
            ? 'Lead details'
            : pathname.startsWith('/admin/leads')
              ? 'Leads'
              : pathname.startsWith('/admin/autopilot')
                ? 'Autopilot'
                : pathname.startsWith('/admin/replies')
                  ? 'Replies'
                  : pathname.startsWith('/admin/claims')
                    ? 'Claims'
                : pathname.startsWith('/admin/import')
                  ? 'CSV import'
                  : pathname.startsWith('/admin/cities')
                    ? 'Cities'
                    : 'Dashboard';

  return (
    <div className="flex min-h-screen bg-slate-100 text-ink">
      <aside className="hidden w-56 shrink-0 border-r border-border bg-white p-4 md:block">
        <Link to="/admin" className="flex items-center gap-2 text-lg font-bold text-ink no-underline">
          <img
            src="/logo-mark.svg"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7"
            aria-hidden="true"
          />
          {BRAND.name}
        </Link>
        <p className="mt-0.5 text-xs text-muted">Admin · verification first</p>
        <nav className="mt-8 space-y-1" aria-label="Admin">
          {NAV.map((n) => {
            const active =
              pathname === n.href || (n.href !== '/admin' && pathname.startsWith(n.href));
            return (
              <Link
                key={n.href}
                to={n.href}
                className={[
                  'block rounded-lg px-3 py-2 text-sm font-medium no-underline',
                  active ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-surface',
                ].join(' ')}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        <Link to="/" className="mt-8 block text-xs text-muted no-underline hover:text-brand-700">
          ← Public site
        </Link>
      </aside>
      <div className="flex-1">
        <header className="border-b border-border bg-white px-4 py-3 md:px-8">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-lg font-bold text-ink">{heading}</h1>
            <p className="text-xs text-muted">{adminEmail ?? 'admin'}</p>
          </div>
          <nav className="mt-3 flex gap-2 overflow-x-auto md:hidden" aria-label="Admin mobile">
            {NAV.map((n) => (
              <Link key={n.href} to={n.href} className="btn-secondary shrink-0 px-3 py-1.5 text-xs">
                {n.label}
              </Link>
            ))}
          </nav>
        </header>
        <div className="p-4 md:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
