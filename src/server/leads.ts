import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { getStripe, leadEnv } from '../lib/leads/http';
import { isOfferToken } from '../lib/leads/rules';
import { fulfillUnlock, getOfferByToken, unlockPageData } from '../lib/leads/store';

export const getUnlockPage = createServerFn({ method: 'GET' })
  .validator(z.object({ token: z.string(), sessionId: z.string().max(200).optional() }))
  .handler(async ({ data }) => {
    setResponseHeader('Cache-Control', 'private, no-store');
    if (!isOfferToken(data.token)) return null;
    let view = await getOfferByToken(env.DB, data.token);
    if (!view) return null;

    // Finish the unlock on return from Stripe, so a late or missing webhook can't hold it up.
    // Also for offers that lost: that payment still has to be refunded.
    if (data.sessionId) {
      const stripe = getStripe();
      try {
        const session = await stripe?.checkout.sessions.retrieve(data.sessionId);
        if (session && session.metadata?.offerId === view.offer.id) {
          await fulfillUnlock(env.DB, stripe!, leadEnv(), session);
          view = (await getOfferByToken(env.DB, data.token)) ?? view;
        }
      } catch (err) {
        console.error('[leads] could not confirm the payment on return; the webhook will', err);
      }
    }
    return unlockPageData(view, Boolean(data.sessionId));
  });
