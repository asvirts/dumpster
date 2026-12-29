import { createFileRoute } from '@tanstack/react-router';
import { env } from 'cloudflare:workers';
import { seeOther, text } from '../../lib/leads/http';
import { isOfferToken } from '../../lib/leads/rules';
import { optOutByToken } from '../../lib/leads/store';

/**
 * Stops lead offers. Serves the button on the unlock page and one-click unsubscribe from mail
 * apps (RFC 8058), which post without an Origin header, so there is no same-origin check: the
 * token is the credential, and the only effect is fewer emails.
 */
export const Route = createFileRoute('/api/unsubscribe')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const fromMailApp = new URL(request.url).searchParams.get('t');
        const form = fromMailApp ? null : await request.formData().catch(() => null);
        const token = fromMailApp ?? form?.get('token');
        if (!isOfferToken(token)) return text('Not found', 404);
        await optOutByToken(env.DB, token);
        return fromMailApp ? text('Unsubscribed') : seeOther(`/unlock/${token}#stop`);
      },
    },
  },
});
