import { env } from 'cloudflare:workers';
import { clerkMiddleware } from '@clerk/tanstack-react-start/server';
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

const clerkMw = clerkMiddleware();

/**
 * Clerk middleware wrapper:
 * - Always bypasses /api/stripe/webhook so Stripe webhooks work even if Clerk is down.
 * - Gracefully skips Clerk when keys are unset (e.g. local dev without .dev.vars).
 */
const safeClerkMiddleware = createMiddleware().server(async (ctx) => {
  const path = new URL(ctx.request.url).pathname;
  if (path === '/api/stripe/webhook') {
    return ctx.next();
  }

  const secretKey = env.CLERK_SECRET_KEY?.trim();
  const publishableKey =
    env.VITE_CLERK_PUBLISHABLE_KEY?.trim() ||
    env.PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ||
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();

  if (!secretKey || !publishableKey) {
    return ctx.next();
  }

  const serverFn = clerkMw.options.server;
  if (typeof serverFn === 'function') {
    return serverFn(ctx as never);
  }
  return ctx.next();
});

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware, adminGuardMiddleware, safeClerkMiddleware],
}));
