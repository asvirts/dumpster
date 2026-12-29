import { createFileRoute } from '@tanstack/react-router';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { paidCampaignFromAttribution, parseAttributionCookie } from '../../lib/analytics';
import { getDb } from '../../lib/db';
import { events } from '../../lib/schema';

const trackCallSchema = z.object({
  src: z.string().max(80).optional(),
  path: z.string().max(240).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(40).optional(),
  size: z.string().max(20).optional(),
  slug: z.string().max(120).optional(),
  partner: z.string().max(80).optional(),
  sourceBucket: z.enum(['paid', 'organic']).optional(),
  paidCampaign: z.string().max(120).optional(),
  msclkid: z.string().max(128).optional(),
  utmSource: z.string().max(80).optional(),
  utmMedium: z.string().max(80).optional(),
  utmCampaign: z.string().max(120).optional(),
  utmTerm: z.string().max(120).optional(),
});

export const Route = createFileRoute('/api/track-call')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const raw = await request.text();
          if (raw.length > 0 && raw.length <= 4096) {
            const parsed = trackCallSchema.safeParse(JSON.parse(raw));
            if (parsed.success) {
              const d = parsed.data;
              const cookieAttr = parseAttributionCookie(request.headers.get('cookie'));
              const cookiePaidCampaign = paidCampaignFromAttribution(cookieAttr);
              const paidCampaign = d.paidCampaign || cookiePaidCampaign || null;
              const sourceBucket = d.sourceBucket ?? (paidCampaign ? 'paid' : 'organic');
              const db = getDb();
              await db.insert(events).values({
                id: nanoid(),
                type: 'call_click',
                path: d.path || null,
                queryJson: JSON.stringify({
                  partner: d.partner ?? 'pay_per_call',
                  src: d.src ?? null,
                  city: d.city ?? null,
                  state: d.state ?? null,
                  size: d.size ?? null,
                  slug: d.slug ?? null,
                  sourceBucket,
                  paidCampaign,
                  msclkid: d.msclkid ?? cookieAttr.msclkid ?? null,
                  utmSource: d.utmSource ?? cookieAttr.utm_source ?? null,
                  utmMedium: d.utmMedium ?? cookieAttr.utm_medium ?? null,
                  utmCampaign: d.utmCampaign ?? cookieAttr.utm_campaign ?? null,
                  utmTerm: d.utmTerm ?? cookieAttr.utm_term ?? null,
                }),
              });
            }
          }
        } catch {
          /* best-effort call tracking */
        }

        return new Response(null, {
          status: 204,
          headers: {
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow',
          },
        });
      },
    },
  },
});
