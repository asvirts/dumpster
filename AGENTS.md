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

Admin is at `/admin`. Local bypass: `ADMIN_BYPASS=1` in `.dev.vars` **only** under `bun run dev`. Production: set secrets `CF_ACCESS_TEAM_DOMAIN` + `CF_ACCESS_AUD` and put Access on `/admin*` (Worker verifies the Access JWT).

## Stack

- TanStack Start (`@tanstack/react-start` + `@tanstack/react-router`) + `@cloudflare/vite-plugin` (Cloudflare Workers)
- React 19 + Vite 8
- Cloudflare D1 + Drizzle ORM
- Tailwind CSS v4
- MapLibre + OpenFreeMap tiles
- WorkOS AuthKit (`@workos-inc/node`) for operator portal sign-in
- Stripe Checkout + webhook + auto-buy for paid lead unlocks
- Resend + Resend Inbound for transactional emails & reply handling
- Cloudflare Cron Triggers (`0 14 * * *`, `*/15 * * * *`) in `src/worker-entry.ts`

## Documentation

- [TanStack Start](https://tanstack.com/start/latest)
- [Cloudflare Workers TanStack Start Guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/)
- [Cloudflare Vite Plugin](https://developers.cloudflare.com/workers/vite-plugin/)
