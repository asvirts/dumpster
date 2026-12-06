import { createFileRoute } from '@tanstack/react-router';
import {
  cookiePassword,
  safeReturnTo,
  setSessionCookie,
  STATE_COOKIE,
  workos,
} from '../../lib/auth';
import { createResponseCookieJar } from '../../lib/cookies';

export const Route = createFileRoute('/auth/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const cookies = createResponseCookieJar(request);

        const fail = (message: string, status: 400 | 500 = 400) => {
          const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' });
          cookies.apply(headers);
          return new Response(`${message}\n\nTry signing in again: /auth/login`, {
            status,
            headers,
          });
        };

        const error = url.searchParams.get('error');
        if (error) {
          return fail(`Sign-in failed: ${url.searchParams.get('error_description') || error}`);
        }

        const code = url.searchParams.get('code');
        if (!code) return fail('Missing authorization code.');

        const [nonce, ...rest] = (url.searchParams.get('state') ?? '').split(':');
        const expected = cookies.get(STATE_COOKIE);
        cookies.delete(STATE_COOKIE, { path: '/auth' });
        if (!nonce || !expected || nonce !== expected) {
          return fail('Sign-in expired or was started in another browser.');
        }
        const returnTo = safeReturnTo(rest.join(':'), '/portal');

        try {
          const { sealedSession } = await workos().userManagement.authenticateWithCode({
            code,
            session: { sealSession: true, cookiePassword: cookiePassword() },
          });
          if (!sealedSession) return fail('Sign-in did not return a session.', 500);
          setSessionCookie(cookies, url, sealedSession);
        } catch (err) {
          console.error('[auth] code exchange failed', err);
          return fail('Could not complete sign-in.', 500);
        }

        const headers = new Headers({ Location: returnTo });
        cookies.apply(headers);
        return new Response(null, { status: 302, headers });
      },
    },
  },
});
