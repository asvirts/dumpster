import { env } from 'cloudflare:workers';
import Stripe from 'stripe';
import type { LeadEnv } from './email';

type LeadWorkerEnv = LeadEnv & { STRIPE_SECRET_KEY?: string; STRIPE_WEBHOOK_SECRET?: string };

export function leadEnv(): LeadWorkerEnv {
  return env as unknown as LeadWorkerEnv;
}

export function getStripe(): Stripe | null {
  const key = leadEnv().STRIPE_SECRET_KEY;
  return key ? new Stripe(key, { httpClient: Stripe.createFetchHttpClient() }) : null;
}

/** Browsers always send Origin on a form POST or fetch, so a missing one is not a visitor. */
export function isSameOrigin(request: Request): boolean {
  return request.headers.get('origin') === new URL(request.url).origin;
}

const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

export function text(body: string, status = 200): Response {
  return new Response(body, { status, headers: NO_STORE });
}

export function seeOther(location: string): Response {
  return new Response(null, { status: 303, headers: { ...NO_STORE, Location: location } });
}
