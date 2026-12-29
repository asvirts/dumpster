import { createFileRoute } from '@tanstack/react-router';
import { env } from 'cloudflare:workers';
import { isSameOrigin, json, leadEnv } from '../../lib/leads/http';
import { leadInputSchema } from '../../lib/leads/rules';
import { submitLead } from '../../lib/leads/store';

const MAX_BODY_CHARS = 8_000;

export const Route = createFileRoute('/api/leads')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isSameOrigin(request)) return json({ error: 'Please send the form from our site.' }, 403);
        let body: unknown;
        try {
          const raw = await request.text();
          if (raw.length > MAX_BODY_CHARS) return json({ error: 'That is too much text.' }, 413);
          body = JSON.parse(raw);
        } catch {
          return json({ error: 'Something went wrong. Please try again.' }, 400);
        }
        // Honeypot: people never see this field. Answer as if it worked.
        if ((body as { website?: unknown } | null)?.website) return json({ ok: true }, 201);

        const parsed = leadInputSchema.safeParse(body);
        if (!parsed.success) {
          return json({ error: parsed.error.issues[0]?.message ?? 'Check the form.' }, 400);
        }
        const result = await submitLead(
          env.DB,
          leadEnv(),
          parsed.data,
          request.headers.get('cf-connecting-ip'),
        );
        switch (result.status) {
          case 'rate-limited':
            return json({ error: 'Too many requests from your network. Try again in an hour.' }, 429);
          case 'unknown-city':
            return json({ error: 'Pick a city from our directory first.' }, 400);
          case 'duplicate':
            return json({ ok: true, duplicate: true });
          case 'created':
            return json({ ok: true }, 201);
        }
      },
    },
  },
});
