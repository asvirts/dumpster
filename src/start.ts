import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from '@tanstack/react-start';
import { isLocalAdminBypass, verifyAccessJwt } from './lib/access';
import { canonicalRedirect } from './lib/canonical-url';

const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === 'serverFn',
});

/**
 * Canonical URL 301 redirect:
 * - www.findadumpster.net / *.workers.dev -> https://findadumpster.net
 * - strip trailing slashes, lowercase public slugs
 * - skips /api/*, /auth/*, /_serverFn*, /robots.txt, /sitemap.xml
 */
const canonicalMiddleware = createMiddleware().server(async ({ request, next }) => {
  const path = new URL(request.url).pathname;
  if (
    !path.startsWith('/api/') &&
    !path.startsWith('/auth/') &&
    !path.startsWith('/_serverFn') &&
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
  requestMiddleware: [canonicalMiddleware, csrfMiddleware, adminGuardMiddleware],
}));
