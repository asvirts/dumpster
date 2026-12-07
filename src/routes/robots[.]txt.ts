import { createFileRoute } from '@tanstack/react-router';
import { siteUrl } from '../lib/site';

/**
 * robots.txt — allow public crawl surface, block private/redirect surfaces, point to sitemap.
 * Keep in sync with noIndex routes (compare, search, 404, admin layout, outbound /go/).
 */
export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: async () => {
        const base = siteUrl();

        const body = `# Find A Dumpster
User-agent: *
Allow: /

# Private / redirect / non-indexable surfaces
Disallow: /admin
Disallow: /admin/
Disallow: /go/
Disallow: /api/
Disallow: /compare
Disallow: /compare?

# Faceted search URLs are thin duplicates; /search itself is noindex, follow
Disallow: /search?

Sitemap: ${base}/sitemap.xml
`;

        return new Response(body, {
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=86400',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      },
    },
  },
});
