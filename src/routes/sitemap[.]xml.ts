import { createFileRoute } from '@tanstack/react-router';
import { renderUrlset } from '../lib/sitemap';
import { getSitemapEntries } from '../server/sitemap';

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const entries = await getSitemapEntries();
        const body = renderUrlset(entries);

        return new Response(body, {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      },
    },
  },
});
