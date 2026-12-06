import { createFileRoute } from '@tanstack/react-router';
import {
  authConfigured,
  loadSession,
  redirectUri,
  safeReturnTo,
  STATE_COOKIE,
  workos,
} from '../../lib/auth';
import { createResponseCookieJar } from '../../lib/cookies';

export const Route = createFileRoute('/auth/login')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const cookies = createResponseCookieJar(request);
        const returnTo = safeReturnTo(url.searchParams.get('returnTo'), '/portal');

        let signedIn = false;
        try {
          signedIn = Boolean(await loadSession(cookies, url));
        } catch (err) {
          console.error('[auth] could not load session', err);
        }
        if (signedIn) {
          const headers = new Headers({ Location: returnTo });
          cookies.apply(headers);
          return new Response(null, { status: 302, headers });
        }

        if (!authConfigured()) {
          return new Response('Sign-in is not configured (WORKOS_* variables are missing).', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }

        const nonce = crypto.randomUUID();
        cookies.set(STATE_COOKIE, nonce, {
          path: '/auth',
          httpOnly: true,
          sameSite: 'lax',
          secure: url.protocol === 'https:',
          maxAge: 60 * 10,
        });

        const screenHint =
          url.searchParams.get('screenHint') === 'sign-up' ? 'sign-up' : undefined;
        const authorizationUrl = workos().userManagement.getAuthorizationUrl({
          provider: 'authkit',
          redirectUri: redirectUri(url),
          state: `${nonce}:${returnTo}`,
          screenHint,
          invitationToken: url.searchParams.get('invitation_token') ?? undefined,
          loginHint: url.searchParams.get('login_hint') ?? undefined,
        });

        const headers = new Headers({ Location: authorizationUrl });
        cookies.apply(headers);
        return new Response(null, { status: 302, headers });
      },
    },
  },
});
