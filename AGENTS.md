## Development

Start the local dev server (Vite + `@cloudflare/vite-plugin` workerd + local D1):

```
bun run dev
```

First-time local data:

```
bun run db:setup:local
```

Typecheck, test, and build:

```
bun run types
bun run check
bun test
bun run build
```

Admin is at `/admin` (including `/admin/monetization` and `/admin/indexnow`). Local bypass: `ADMIN_BYPASS=1` in `.dev.vars` **only** under `bun run dev`. Production: set secrets `CF_ACCESS_TEAM_DOMAIN` + `CF_ACCESS_AUD` and put Access on `/admin*` (Worker verifies the Access JWT).

## Stack

- TanStack Start (`@tanstack/react-start` + `@tanstack/react-router`) + `@cloudflare/vite-plugin` (Cloudflare Workers)
- React 19 + Vite 8
- Cloudflare D1 + Drizzle ORM
- Tailwind CSS v4
- MapLibre + OpenFreeMap tiles
- Affiliate clickouts (`/go/$partner`) + Pay-Per-Call (`/api/track-call`) configured via env vars (see `docs/monetization.md`)
- Quote form + pay-by-link leads (Resend, Stripe Checkout, hourly cron; see `docs/leads.md`)
- Google AdSense on `/guides` pages only
- IndexNow instant indexing (`INDEXNOW_KEY` + `public/<key>.txt`, auto-pings on admin edits, `/admin/indexnow`, and `bun run indexnow:submit`)

## Documentation

- [TanStack Start](https://tanstack.com/start/latest)
- [Cloudflare Workers TanStack Start Guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/)
- [Cloudflare Vite Plugin](https://developers.cloudflare.com/workers/vite-plugin/)
