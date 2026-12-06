import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useRouterState,
} from '@tanstack/react-router';
import {
  SafeClerkShow,
  SafeOrganizationSwitcher,
  SafeSignInButton,
  SafeUserButton,
} from '../components/ClerkWidgets';
import { BRAND } from '../lib/constants';
import { getPortalAuth } from '../server/portal';

const NAV = [
  { href: '/portal', label: 'Overview' },
  { href: '/portal/leads', label: 'Leads' },
  { href: '/portal/listing', label: 'Listing' },
] as const;

export const Route = createFileRoute('/portal')({
  beforeLoad: async ({ location }) => {
    const auth = await getPortalAuth();
    if (auth.configured && auth.userId && !auth.orgId && location.pathname !== '/portal/select-org') {
      throw redirect({ to: '/portal/select-org' });
    }
    return { portalAuth: auth };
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
  const { portalAuth } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const pageTitle =
    pathname === '/portal/leads'
      ? 'Leads'
      : pathname === '/portal/listing'
        ? 'Listing'
        : pathname === '/portal/select-org'
          ? 'Select organization'
          : 'Overview';

  return (
    <div className="flex min-h-screen bg-slate-100 text-ink">
      <aside className="hidden w-56 shrink-0 border-r border-border bg-white p-4 md:block">
        <Link to="/portal" className="flex items-center gap-2 text-lg font-bold text-ink no-underline">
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
          {NAV.map((n) => {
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
            <h1 className="text-lg font-bold text-ink">{pageTitle}</h1>
            <div className="flex items-center gap-3">
              <SafeOrganizationSwitcher afterUrl="/portal" />
              <SafeClerkShow when="signed-in">
                <SafeUserButton />
              </SafeClerkShow>
              <SafeClerkShow when="signed-out">
                <SafeSignInButton />
              </SafeClerkShow>
            </div>
          </div>
          <nav className="mt-3 flex gap-2 overflow-x-auto md:hidden" aria-label="Portal mobile">
            {NAV.map((n) => (
              <Link key={n.href} to={n.href} className="btn-secondary shrink-0 px-3 py-1.5 text-xs">
                {n.label}
              </Link>
            ))}
          </nav>
        </header>
        <div className="p-4 md:p-8">
          {!portalAuth.configured ? (
            <div className="card p-6">
              <h2 className="font-bold text-ink">Portal authentication not configured</h2>
              <p className="mt-2 text-sm text-muted">
                Set <code>VITE_CLERK_PUBLISHABLE_KEY</code> (or{' '}
                <code>PUBLIC_CLERK_PUBLISHABLE_KEY</code>) and <code>CLERK_SECRET_KEY</code> to
                enable operator portal sign-in.
              </p>
            </div>
          ) : !portalAuth.userId ? (
            <div className="card p-6">
              <h2 className="font-bold text-ink">Sign in to the operator portal</h2>
              <p className="mt-2 text-sm text-muted">
                Sign in with your Clerk account to manage your claimed listing and unlock leads.
              </p>
              <div className="mt-4">
                <SafeSignInButton />
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </div>
    </div>
  );
}
