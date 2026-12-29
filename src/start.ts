import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from '@tanstack/react-start';
import { isLocalAdminBypass, verifyAccessJwt } from './lib/access';
import { CANONICAL_HOST, canonicalRedirect } from './lib/canonical-url';

const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === 'serverFn',
});

/**
 * Security & transport headers for HTML and route responses.
 * Sends HSTS on the canonical HTTPS origin plus nosniff / frame / referrer defaults.
 */
const securityHeadersMiddleware = createMiddleware().server(async ({ request, next }) => {
  const result = await next();
  const url = new URL(request.url);
  const headers = new Headers(result.response.headers);
  if (!headers.has('X-Content-Type-Options')) {
    headers.set('X-Content-Type-Options', 'nosniff');
  }
  if (!headers.has('X-Frame-Options')) {
    headers.set('X-Frame-Options', 'DENY');
  }
  if (!headers.has('Referrer-Policy')) {
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  }
  if (url.protocol === 'https:' && url.hostname === CANONICAL_HOST) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  return {
    ...result,
    response: new Response(result.response.body, {
      status: result.response.status,
      statusText: result.response.statusText,
      headers,
    }),
  };
});

/**
 * Canonical URL 301 redirect:
 * - www.findadumpster.net / *.workers.dev -> https://findadumpster.net
 * - strip trailing slashes, lowercase public slugs
 * - skips /api/*, /go/*, /_serverFn*, /_server/*, /.vite/*, /assets/*, /robots.txt, /sitemap.xml
 */
const canonicalMiddleware = createMiddleware().server(async ({ request, next }) => {
  const path = new URL(request.url).pathname;
  if (
    !path.startsWith('/api/') &&
    !path.startsWith('/go/') &&
    !path.startsWith('/_serverFn') &&
    !path.startsWith('/_server/') &&
    !path.startsWith('/.vite/') &&
    !path.startsWith('/assets/') &&
    path !== '/robots.txt' &&
    path !== '/sitemap.xml'
  ) {
    const target = canonicalRedirect(request.url, request.method);
    if (target) {
      return Response.redirect(target, 301);
    }
  }
  return next();
});

/**
 * Admin HTTP route guard:
 * - Local: ADMIN_BYPASS=1 AND Vite DEV mode only
 * - Production: verified Cloudflare Access JWT (CF_ACCESS_TEAM_DOMAIN + CF_ACCESS_AUD)
 *
 * Admin server functions also enforce this independently via adminMiddleware.
 */
const adminGuardMiddleware = createMiddleware().server(async ({ request, next }) => {
  const path = new URL(request.url).pathname;
  if (path.startsWith('/admin')) {
    if (!isLocalAdminBypass()) {
      const verified = await verifyAccessJwt(request);
      if (!verified.ok) {
        return new Response(
          `Admin access denied: ${verified.error}\n\nLocal development: set ADMIN_BYPASS=1 in .dev.vars and run \`bun run dev\`.`,
          { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
        );
      }
    }
  }
  return next();
});

export const startInstance = createStart(() => ({
  requestMiddleware: [
    securityHeadersMiddleware,
    canonicalMiddleware,
    csrfMiddleware,
    adminGuardMiddleware,
  ],
}));
