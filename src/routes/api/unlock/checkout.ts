import { createFileRoute } from '@tanstack/react-router';
import { env } from 'cloudflare:workers';
import { getStripe, isSameOrigin, seeOther, text } from '../../../lib/leads/http';
import { isOfferToken } from '../../../lib/leads/rules';
import { createUnlockCheckout, getOfferByToken, offerIsOpen } from '../../../lib/leads/store';

export const Route = createFileRoute('/api/unlock/checkout')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const form = await request.formData().catch(() => null);
        const token = form?.get('token');
        if (!isOfferToken(token)) return text('Not found', 404);
        const back = `/unlock/${token}`;
        if (!isSameOrigin(request)) return seeOther(`${back}?error=1`);

        const view = await getOfferByToken(env.DB, token);
        if (!view) return text('Not found', 404);
        // Already sold or closed: the page says so.
        if (!offerIsOpen(view)) return seeOther(back);

        const stripe = getStripe();
        if (!stripe) return seeOther(`${back}?error=1`);
        try {
          const origin = new URL(request.url).origin;
          const url = await createUnlockCheckout(env.DB, stripe, origin, view);
          return seeOther(url ?? `${back}?error=1`);
        } catch (err) {
          console.error('[leads] checkout failed', view.offer.id, err);
          return seeOther(`${back}?error=1`);
        }
      },
    },
  },
});
