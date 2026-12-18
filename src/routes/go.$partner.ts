import { createFileRoute } from '@tanstack/react-router';
import { nanoid } from 'nanoid';
import { isAffiliatePartnerId } from '../lib/affiliates';
import { resolvePartnerRedirect } from '../lib/affiliates.server';
import { getDb } from '../lib/db';
import { events } from '../lib/schema';

export const Route = createFileRoute('/go/$partner')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const rawPartner = params.partner;
        if (!isAffiliatePartnerId(rawPartner)) {
          return new Response('Partner not found', {
            status: 404,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              'X-Robots-Tag': 'noindex, nofollow',
            },
          });
        }

        const sp = new URL(request.url).searchParams;
        const clean = (key: string, max = 120) => {
          const v = sp.get(key)?.trim();
          return v ? v.slice(0, max) : undefined;
        };

        const ctx = {
          src: clean('src', 64),
          cat: clean('cat', 40),
          city: clean('city', 100),
          state: clean('state', 40),
          citySlug: clean('citySlug', 100),
          stateSlug: clean('stateSlug', 40),
          zip: clean('zip', 20),
          size: clean('size', 20),
          slug: clean('slug', 120),
          from: clean('from', 240),
        };

        const { url, configured, subId, category, linkId } = resolvePartnerRedirect(
          rawPartner,
          ctx,
        );

        try {
          const db = getDb();
          await db.insert(events).values({
            id: nanoid(),
            type: 'affiliate_click',
            path: ctx.from || `/go/${rawPartner}`,
            queryJson: JSON.stringify({
              partner: rawPartner,
              configured,
              category: category ?? null,
              linkId: linkId ?? null,
              src: ctx.src ?? null,
              city: ctx.city ?? null,
              state: ctx.state ?? null,
              size: ctx.size ?? null,
              slug: ctx.slug ?? null,
              subId: subId || null,
            }),
          });
        } catch {
          /* best-effort click logging */
        }

        return new Response(null, {
          status: 302,
          headers: {
            Location: url,
            'Cache-Control': 'no-store, no-cache, must-revalidate',
            'X-Robots-Tag': 'noindex, nofollow',
            'Referrer-Policy': 'no-referrer-when-downgrade',
          },
        });
      },
    },
  },
});
