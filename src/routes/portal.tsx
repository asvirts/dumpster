import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useRouterState,
} from '@tanstack/react-router';
import { loginPath } from '../lib/auth-paths';
import { BRAND } from '../lib/constants';
import { PORTAL_NAV, portalTitle } from '../lib/portal-nav';
import { getPortalSession } from '../server/portal';

export const Route = createFileRoute('/portal')({
  beforeLoad: async ({ location }) => {
    const session = await getPortalSession();
    if (!session.signedIn) {
      throw redirect({
        href: loginPath(location.href),
      });
    }
    if (!session.orgId && location.pathname !== '/portal/select-org') {
      throw redirect({ to: '/portal/select-org' });
    }
    return { portalSession: session };
  },
  head: () => ({
    meta: [
      { title: `Portal · ${BRAND.name}` },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: PortalLayout,
});

function PortalLayout() {
  const { portalSession } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const title = portalTitle(pathname);

  return (
    <div className="flex min-h-screen bg-slate-100 text-ink">
      <aside className="hidden w-56 shrink-0 border-r border-border bg-white p-4 md:block">
        <Link
          to="/portal"
          className="flex items-center gap-2 text-lg font-bold text-ink no-underline"
        >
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
        <p className="mt-0.5 text-xs text-muted">Operator portal</p>
        <nav className="mt-8 space-y-1" aria-label="Portal">
          {PORTAL_NAV.map((n) => {
            const active =
              pathname === n.href || (n.href !== '/portal' && pathname.startsWith(n.href));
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
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-lg font-bold text-ink">{title}</h1>
            <div className="flex items-center gap-3">
              {portalSession.orgId && (
                <Link
                  to="/portal/select-org"
                  className="text-sm font-medium text-slate-700 no-underline hover:text-brand-700"
                  title="Switch company"
                >
                  {portalSession.orgName ?? 'Company'} <span aria-hidden="true">▾</span>
                </Link>
              )}
              {portalSession.userEmail && (
                <form method="POST" action="/auth/logout" className="flex items-center gap-3">
                  <span className="hidden max-w-56 truncate text-xs text-muted sm:inline">
                    {portalSession.userEmail}
                  </span>
                  <button type="submit" className="btn-secondary px-3 py-1.5 text-xs">
                    Sign out
                  </button>
                </form>
              )}
            </div>
          </div>
          <nav className="mt-3 flex gap-2 overflow-x-auto md:hidden" aria-label="Portal mobile">
            {PORTAL_NAV.map((n) => (
              <Link
                key={n.href}
                to={n.href}
                className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
              >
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
