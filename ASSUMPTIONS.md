# Implementation Assumptions

Documented for Find A Dumpster on TanStack Start + Cloudflare Workers + D1, updated for affiliate + pay-per-call + guide AdSense monetization.

1. **Brand:** Find A Dumpster at findadumpster.net.
2. **Stack:** TanStack Start + React 19 + Vite 8 + Cloudflare Workers (`@cloudflare/vite-plugin`) + D1 + Drizzle ORM + Tailwind CSS v4.
3. **Geo:** City/ZIP matching via service-area tables + optional haversine distance from city center to operator HQ. No PostGIS.
4. **Seeded operators:** Historical seed placeholders used 555 numbers / example.com and are marked `is_demo = 1`, unpublished. Production priority metros use web-researched real operators (`seed/real-operators-priority-metros-2026-08-11.sql`). Admin `createOperator` / `updateOperator` refuse to publish 555 / example.com / SEED PLACEHOLDER contacts. Public search and sitemap exclude `is_demo`.
5. **Monetization (Affiliate + Pay-Per-Call + AdSense):** Replaced the earlier on-site pay-per-lead (WorkOS + Stripe Checkout + Resend autopilot) funnel in early December 2026. An on-site quote form came back at the end of December with pay-by-link leads and no operator accounts (`docs/leads.md`). Visitors are directed to configured affiliate partners (`/go/$partner`) and/or a pay-per-call tracking line (`PAY_PER_CALL_PHONE`) via `PartnerQuoteBox`, `OperatorCard`, `Header`, and `MobileMonetizationBar`. Zero-leakage rule: once any partner env var or `PAY_PER_CALL_PHONE` is configured, unconfigured partners and free operator phone/website CTAs are hidden.
6. **Legal & network approval pages:** `/disclosure`, `/privacy`, and `/terms` are linked from the footer and included in `sitemap.xml` to satisfy CJ Affiliate, Impact, Awin, Angi, Thumbtack, and FTC disclosure requirements.
7. **Pricing (directory):** Typical min–max ranges and notes, not live inventory or booking.
8. **Brokers:** Schema flag + hidden by default in search (`excludeBrokers` default true).
9. **Maps:** MapLibre GL + OpenFreeMap tiles (no Mapbox/Google key).
10. **Admin auth:** Production verifies Cloudflare Access JWT (`CF_ACCESS_TEAM_DOMAIN` + `CF_ACCESS_AUD`; header `Cf-Access-Jwt-Assertion`). Local only: `ADMIN_BYPASS=1` **and** Vite DEV mode. Do not trust the Access email header alone.
11. **Non-destructive D1 schema:** Unused legacy columns/tables (`leads`, `inbound_emails`) remain intact in `migrations/*.sql` so existing production D1 data is not dropped or broken.
12. **Coverage:** Seeded priority metros and all 50 states; uncovered cities/searches fall back cleanly to partner quote CTAs.
13. **Guides:** Markdown content collections (`src/content/guides/*.md`) for evergreen education.
14. **City intelligence:** Editable in admin (`/admin/cities`) without code deploys.
15. **Ads:** Google AdSense (`ADSENSE_CLIENT`) loads only on `/guides` and `/guides/$slug`. Money/directory pages (home, state, city, search, compare, operator) stay AdSense-free to maximize partner click and call conversions.
