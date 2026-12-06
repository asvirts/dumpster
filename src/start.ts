import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from '@tanstack/react-start';
import { isLocalAdminBypass, verifyAccessJwt } from './lib/access';

const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === 'serverFn',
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
  requestMiddleware: [csrfMiddleware, adminGuardMiddleware],
}));
