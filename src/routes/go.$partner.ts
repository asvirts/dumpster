import { createFileRoute } from '@tanstack/react-router';
import { nanoid } from 'nanoid';
import { resolvePartnerRedirect } from '../lib/affiliates.server';
import { getDb } from '../lib/db';
import {
  buildMethodNotAllowedResponse,
  handleGuardedGoRequest,
  type GuardedGoDeps,
} from '../lib/go-guard';
import { events } from '../lib/schema';

const goDeps: GuardedGoDeps = {
  resolveRedirect: (partner, ctx) => resolvePartnerRedirect(partner, ctx),
  logClick: async (partner, ctx, redirect) => {
    const db = getDb();
    await db.insert(events).values({
      id: nanoid(),
      type: 'affiliate_click',
      path: ctx.from || `/go/${partner}`,
      queryJson: JSON.stringify({
        partner,
        configured: redirect.configured,
        category: redirect.category ?? null,
        linkId: redirect.linkId ?? null,
        src: ctx.src ?? null,
        city: ctx.city ?? null,
        state: ctx.state ?? null,
        size: ctx.size ?? null,
        slug: ctx.slug ?? null,
        subId: redirect.subId || null,
        sourceBucket: ctx.paidCampaign ? 'paid' : 'organic',
        paidCampaign: ctx.paidCampaign ?? null,
        msclkid: ctx.msclkid ?? null,
        utmCampaign: ctx.utmCampaign ?? null,
      }),
    });
  },
};

export const Route = createFileRoute('/go/$partner')({
  server: {
    handlers: {
      HEAD: async () => buildMethodNotAllowedResponse(),
      GET: async ({ request, params }) => handleGuardedGoRequest(request, params.partner, goDeps),
      POST: async ({ request, params }) => handleGuardedGoRequest(request, params.partner, goDeps),
    },
  },
});
