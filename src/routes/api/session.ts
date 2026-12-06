import { createFileRoute } from '@tanstack/react-router';
import { loadSession, organizationName } from '../../lib/auth';
import { createResponseCookieJar } from '../../lib/cookies';

/**
 * Who is signed in, for components on cached (anonymous) public pages. Never cached.
 */
export const Route = createFileRoute('/api/session')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const cookies = createResponseCookieJar(request);
        const auth = await loadSession(cookies, new URL(request.url));
        const orgName = auth?.orgId ? await organizationName(auth.orgId) : null;
        const headers = new Headers({
          'Content-Type': 'application/json',
          'Cache-Control': 'private, no-store',
          'X-Robots-Tag': 'noindex',
        });
        cookies.apply(headers);
        return new Response(
          JSON.stringify({
            signedIn: Boolean(auth),
            hasOrg: Boolean(auth?.orgId),
            orgName,
            userEmail: auth?.user.email ?? null,
          }),
          { status: 200, headers },
        );
      },
    },
  },
});
