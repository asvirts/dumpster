import { createFileRoute } from '@tanstack/react-router';
import {
  authConfigured,
  clearSessionCookie,
  cookiePassword,
  SESSION_COOKIE,
  workos,
} from '../../lib/auth';
import { createResponseCookieJar } from '../../lib/cookies';

const FORM_TYPES = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'];

export const Route = createFileRoute('/auth/logout')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const contentType = (request.headers.get('content-type') ?? '')
          .split(';')[0]!
          .trim()
          .toLowerCase();
        if (FORM_TYPES.includes(contentType) && request.headers.get('origin') !== url.origin) {
          return new Response('Cross-site POST form submissions are forbidden', { status: 403 });
        }

        const cookies = createResponseCookieJar(request);
        const sealed = cookies.get(SESSION_COOKIE);
        clearSessionCookie(cookies);

        let target = '/';
        if (sealed && authConfigured()) {
          try {
            target = await workos()
              .userManagement.loadSealedSession({
                sessionData: sealed,
                cookiePassword: cookiePassword(),
              })
              .getLogoutUrl({ returnTo: `${url.origin}/` });
          } catch (err) {
            console.warn('[auth] logout URL unavailable', err);
          }
        }

        const headers = new Headers({ Location: target });
        cookies.apply(headers);
        return new Response(null, { status: 302, headers });
      },
    },
  },
});
