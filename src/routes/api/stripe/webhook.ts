import { createFileRoute } from '@tanstack/react-router';
import { env } from 'cloudflare:workers';
import type Stripe from 'stripe';
import { getStripe, json, leadEnv, text } from '../../../lib/leads/http';
import { fulfillUnlock } from '../../../lib/leads/store';

export const Route = createFileRoute('/api/stripe/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const stripe = getStripe();
        const secret = leadEnv().STRIPE_WEBHOOK_SECRET;
        if (!stripe || !secret) return text('Stripe is not configured', 503);
        const signature = request.headers.get('stripe-signature');
        if (!signature) return text('Missing signature', 400);

        let event: Stripe.Event;
        try {
          // Workers only has async Web Crypto; the sync constructEvent throws there.
          event = await stripe.webhooks.constructEventAsync(await request.text(), signature, secret);
        } catch {
          return text('Invalid signature', 400);
        }
        if (
          event.type === 'checkout.session.completed' ||
          event.type === 'checkout.session.async_payment_succeeded'
        ) {
          try {
            await fulfillUnlock(env.DB, stripe, leadEnv(), event.data.object);
          } catch (err) {
            // A 500 makes Stripe send the event again.
            console.error('[leads] webhook failed', event.id, err);
            return text('Handler error', 500);
          }
        }
        return json({ received: true });
      },
    },
  },
});
