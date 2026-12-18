# Monetization Setup (Affiliate Clickouts, Pay-Per-Call & Guide AdSense)

Find A Dumpster monetizes via three complementary channels configured via `wrangler.jsonc` / Cloudflare Workers environment variables (`src/lib/affiliates.ts`, `src/lib/angi-links.ts`, `src/lib/affiliates.server.ts`):

1. **Affiliate Clickouts (`/go/$partner`)** — Outbound quote links to Angi (CJ Affiliate, live), plus drop-in support for Thumbtack, Bark, LoadUp, and 1-800-GOT-JUNK?.
2. **Pay-Per-Call (`PAY_PER_CALL_PHONE`)** — Prominent call-for-quote buttons on hero sections, quote cards, header, and mobile sticky bars.
3. **Google AdSense (Guides Only)** — Loaded strictly on `/guides` and `/guides/$slug` via `ADSENSE_CLIENT` (`public/ads.txt`).

---

## Live Angi CJ Integration (PID `101957784` · CID `7439025`)

Angi is configured out of the box in `wrangler.jsonc` (`vars.AFFILIATE_ANGI_URL`) using the **Waste Material Removal** CJ link (`Link ID 17142837`, 3-month EPC `$17.41`):

- **Primary dumpster & junk removal link:** `/go/angi` → `https://www.jdoqocy.com/click-101957784-17142837?sid=<subid>`
- **Small-cleanout junk removal coverage:** Until a dedicated junk partner (`AFFILIATE_LOADUP_URL` or `AFFILIATE_GOTJUNK_URL`) is added, `JunkRemovalCallout` automatically routes through Angi Waste Material Removal (`src=..._junk`) so small-load traffic stays monetized.
- **High-EPC contextual home-project cross-sells (`ProjectProsBox`):** Pages across services, sizes, guides, cities, states, search, compare, and operators match visitors to relevant Angi project categories via `/go/angi?cat=<category>`:
  - **Siding** (`17344214`, `$450.65` 3M EPC), **Cabinetry** (`17344206`, `$444.19`), **Paving** (`17344204`, `$363.62`), **Painting** (`17344185`, `$350.03`), **Decks** (`17297375`, `$237.85`), **Doors** (`17142839`, `$162.10`), **Moving** (`17141190`, `$85.63`), **Fences** (`17297358`, `$73.61`), **Plumbing** (`17141194`, `$59.37`), **Roofing** (`17142826`, `$58.94`), **Foundations** (`17252545`, `$50.42`), **Cleaning & Maid Services** (`17142832`, `$44.31`), **Additions & Remodeling** (`17142833`, `$42.51`), **Drywall & Plaster** (`17258961`, `$41.76`), **Concrete** (`17297376`, `$12.71`), **Electrical** (`17142831`, `$12.42`), **Custom Home Builders** (`17219562`, `$11.26`), plus **Tree Service** (`17407955`), **Landscaping** (`17344173`), **Gutters** (`17409609`), **Mold & Toxic Substances** (`17409599`), **Water Damage** (`17409608`), **Fire/Smoke Damage** (`17409607`), **Countertops** (`17344210`), **Handyman** (`17141193`), **Garage Builders** (`17219567`), **Flooring** (`17307735`), **Windows** (`17142835`), and **All Home Pros** (`17141197`, `$11.37`).
- **Why no raw CJ logo banners / JS placeholders:** The 5 Angi logo banners in CJ (`17142782`–`17142785`, `17080749`) carry `$0.00–$0.24` EPC, depend on third-party ad-blocked image hosts, and degrade Core Web Vitals. Native, contextual CTA cards routed through `/go/angi` preserve site speed, bypass adblock breakage, and convert at higher CTR.

---

## Partner Environment Variables

Configure or override these in **Cloudflare Dashboard → Workers & Pages → Settings → Variables and Secrets** (or `wrangler.jsonc` / `.dev.vars` locally).

| Env Variable | Partner | Category | Network | Sub-ID Query Param | Signup URL |
|---|---|---|---|---|---|
| `AFFILIATE_ANGI_URL` | Angi (**Active**) | Dumpster + Project Pros | CJ Affiliate | `sid` | [angi.com/landing/affiliatepartners](https://www.angi.com/landing/affiliatepartners) / CJ (`7439025`) |
| `AFFILIATE_THUMBTACK_URL` | Thumbtack | Dumpster | Impact | `subId1` | [partnerships](https://www.thumbtack.com/content/partnerships) / Impact |
| `AFFILIATE_BARK_URL` | Bark | Dumpster | Awin | `clickref` | [bark.com/en/us/affiliates](https://www.bark.com/en/us/affiliates/) |
| `AFFILIATE_LOADUP_URL` | LoadUp | Junk removal | Awin | `clickref` | [goloadup.com/affiliate](https://goloadup.com/affiliate/) |
| `AFFILIATE_GOTJUNK_URL` | 1-800-GOT-JUNK? | Junk removal | CJ Affiliate | `sid` | [1800gotjunk.com/en-us/affiliate-program](https://www.1800gotjunk.com/en-us/affiliate-program) |
| `PAY_PER_CALL_PHONE` | Pay-Per-Call | Phone quote | Service Direct / eLocal / Angi | — | [servicedirect.com](https://servicedirect.com/pay-per-lead-affiliate-program/) / [developers.elocal.com](https://developers.elocal.com/affiliate-apis) |
| `PAY_PER_CALL_LABEL` | Optional button label | Phone quote | — | — | Defaults to `Call for Instant Quotes` |
| `PAY_PER_CALL_HOURS` | Optional subtitle | Phone quote | — | — | Defaults to `Local dumpster availability & fast pricing` |
| `PAY_PER_CALL_PARTNER` | Optional tracking tag | Phone quote | — | — | Defaults to `pay_per_call` |

---

## URL Templates & Sub-ID Attribution

Any `AFFILIATE_*_URL` may be either:
- A standard affiliate tracking URL or CJ deep link (e.g. `https://www.jdoqocy.com/click-101957784-17142837`), or
- A URL template containing optional placeholders:
  `{city}`, `{state}`, `{citySlug}`, `{stateSlug}`, `{zip}`, `{size}`, `{subid}`.

All placeholders are URL-encoded automatically by `buildPartnerTargetUrl()`.

If `{subid}` is not used in the template and the URL does not already define the partner's `subIdParam` (`subId1`, `sid`, or `clickref`), `/go/$partner` appends `<subIdParam>=<placement>[_<category>]_<state>_<city-or-slug>_<size>yd` (truncated to 64 safe characters) so you can trace conversions by page type, project category, size, and metro inside CJ / Impact / Awin. For CJ deep links containing `?url=...`, `sid` is automatically inserted **before** `url=` so CJ captures the sub-ID reliably.

---

## Zero-Leakage Display Rules

- **Before any partner env var is set (`usingFallbackDefaults = true`):** Public quote boxes display Thumbtack, Angi, and LoadUp pointing to public landing URLs so every button works cleanly while affiliate applications are under review. `ProjectProsBox` remains hidden.
- **Once at least one `AFFILIATE_*_URL` or `PAY_PER_CALL_PHONE` is configured:** Unconfigured partners are hidden automatically so no visitor traffic leaks to non-commissioned links.
- Direct free operator phone/website CTAs remain omitted from `OperatorCard`, `operator.$slug`, and `compare`.

---

## Click & Call Tracking

- **Outbound clicks:** Every link routes through `/go/$partner` (with optional `?cat=<category>` for Angi project pros), recording an `affiliate_click` event in D1 `events` (with partner, category, CJ `linkId`, placement `src`, city, state, size, slug, subId) and issuing a `302` redirect with `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`. Client-side GA4 also fires `affiliate_click` with `category`.
- **Call taps:** Clicking a `tel:` CTA fires GA4 `call_cta_click` and sends a non-blocking `navigator.sendBeacon` to `POST /api/track-call`, storing a `call_click` event in D1 `events`.
- **Reporting:** Inspect 24h / 7d / 30d totals, breakdowns by partner / Angi category / placement / city, active CJ link catalog, and recent events at `/admin/monetization`.

---

## Legal & Network Approval Pages

The footer links to four public trust and policy pages included in `/sitemap.xml`:
- `/about` — Editorial Methodology, Verification Standards & Promotional Compliance
- `/disclosure` — FTC Affiliate & Advertising Disclosure
- `/privacy` — Privacy Policy (analytics, third-party affiliate cookies, AdSense)
- `/terms` — Terms of Use

---

## Local Verification

1. Copy `.dev.vars.example` → `.dev.vars` (`ADMIN_BYPASS=1` is enabled by default for local dev; `AFFILIATE_ANGI_URL` is pre-configured in `wrangler.jsonc`).
2. Run `bun run dev` and visit:
   - `/`, `/dumpster-rental/tx/houston`, `/services/roofing-dumpster-rental`, `/sizes/20-yard`, `/guides/dumpster-rental-vs-junk-removal` — verify `HeroQuoteCta`, interactive `PartnerQuoteBox`, `InlineQuoteStrip`, `JunkRemovalCallout`, `ProjectProsBox`, and `MobileMonetizationBar`.
   - `/go/angi?src=city&city=Houston&state=TX` — verify `302` redirect to `https://www.jdoqocy.com/click-101957784-17142837?sid=city_tx_houston`.
   - `/go/angi?cat=roofing&src=service_pros&slug=roofing-dumpster-rental` — verify `302` redirect to `https://www.anrdoezrs.net/click-101957784-17142826?sid=service_pros_roofing_roofing-dumpster-rental`.
   - `/admin/monetization` — verify Angi `Configured` badge, category breakdown, 30-link CJ catalog table, and logged click counts.
