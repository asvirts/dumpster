# Monetization Setup (Affiliate Clickouts & Pay-Per-Call)

Find A Dumpster monetizes via two complementary channels configured via `wrangler.jsonc` / Cloudflare Workers environment variables (`src/lib/affiliates.ts`, `src/lib/angi-links.ts`, `src/lib/affiliates.server.ts`):

1. **Affiliate Clickouts (`/go/$partner`)** — Outbound quote, home warranty, and DIY hauling gear links to Angi, Choice Home Warranty, and GARVEE (CJ Affiliate, live), plus drop-in support for Thumbtack, Bark, LoadUp, and 1-800-GOT-JUNK?.
2. **Pay-Per-Call (`PAY_PER_CALL_PHONE`)** — Prominent call-for-quote buttons on hero sections, quote cards, header, and mobile sticky bars.

---

## Live Angi CJ Integration (PID `101952308` · CID `7439025`)

Angi is configured out of the box in `wrangler.jsonc` (`vars.AFFILIATE_ANGI_URL`) using the **Waste Material Removal** CJ link (`Link ID 17142837`, 3-month EPC `$17.41`):

- **Primary dumpster & junk removal link:** `/go/angi` → `https://www.jdoqocy.com/click-101952308-17142837?sid=<subid>`
- **Small-cleanout junk removal coverage:** Until a dedicated junk partner (`AFFILIATE_LOADUP_URL` or `AFFILIATE_GOTJUNK_URL`) is added, `JunkRemovalCallout` automatically routes through Angi Waste Material Removal (`src=..._junk`) so small-load traffic stays monetized.
- **High-EPC contextual home-project cross-sells (`ProjectProsBox` & `PartnerQuoteBox` quick pills):** Pages across services, sizes, guides, cities, states, search, compare, and operators match visitors to relevant Angi project categories via `/go/angi?cat=<category>` (including the high-EPC quick-pill bar inside `PartnerQuoteBox` with `src=<context>_pill` for `roofing`, `decks`, `siding`, `cabinetry`, `paving`, and `cleaning`):
  - **Siding** (`17344214`, `$450.65` 3M EPC), **Cabinetry** (`17344206`, `$444.19`), **Paving** (`17344204`, `$363.62`), **Painting** (`17344185`, `$350.03`), **Decks** (`17297375`, `$237.85`), **Doors** (`17142839`, `$162.10`), **Moving** (`17141190`, `$85.63`), **Fences** (`17297358`, `$73.61`), **Plumbing** (`17141194`, `$59.37`), **Roofing** (`17142826`, `$58.94`), **Foundations** (`17252545`, `$50.42`), **Cleaning & Maid Services** (`17142832`, `$44.31`), **Additions & Remodeling** (`17142833`, `$42.51`), **Drywall & Plaster** (`17258961`, `$41.76`), **Concrete** (`17297376`, `$12.71`), **Electrical** (`17142831`, `$12.42`), **Custom Home Builders** (`17219562`, `$11.26`), plus **Tree Service** (`17407955`, accepts `cat=tree` or `cat=tree-service`), **Landscaping** (`17344173`), **Gutters** (`17409609`), **Mold & Toxic Substances** (`17409599`), **Water Damage** (`17409608`), **Fire/Smoke Damage** (`17409607`), **Countertops** (`17344210`), **Handyman** (`17141193`), **Garage Builders** (`17219567`), **Flooring** (`17307735`), **Windows** (`17142835`), and **All Home Pros** (`17141197`, `$11.37`).
- **Why no raw CJ logo banners / JS placeholders:** The 5 Angi logo banners in CJ (`17142782`–`17142785`, `17080749`) carry `$0.00–$0.24` EPC, depend on third-party ad-blocked image hosts, and degrade Core Web Vitals. Native, contextual CTA cards routed through `/go/angi` preserve site speed, bypass adblock breakage, and convert at higher CTR.

---

## Live GARVEE CJ Integration (PID `101952308` · CID `7305404`)

GARVEE is configured out of the box in `wrangler.jsonc` (`vars.AFFILIATE_GARVEE_URL`) for context-matched DIY hauling, loading, and teardown gear rendered via `DiyHaulingGearBox` (`getGarveeProductsForContext`) on `/dumpster-rental/$state/$city`, `/services`, `/services/$slug`, `/sizes`, `/sizes/$slug`, and `/guides/$slug`:

- **Default Evergreen link:** `/go/garvee` → `https://www.kqzyfj.com/click-101952308-17010228?sid=<subid>`
- **1600 lb Tow-Behind Steel Dump Trailer ($330.99):** `/go/garvee?cat=tow-dump-trailer` → CJ Product Feed deep link (`17043079`) to `garvee-atv-utv-trailer-tow-behind-ppg-344l1l5u`
- **2200W Demolition Jack Hammer w/ Chisels ($202.99):** `/go/garvee?cat=demolition-jackhammer` → CJ Product Feed deep link (`17043079`) to `2200w-demolition-jack-hammer-pho-0zv51egp`
- **1200 lb Heavy-Duty Poly Dump Cart ($175.99):** `/go/garvee?cat=poly-dump-cart` → CJ Product Feed deep link (`17043079`) to `garvee-poly-dump-cart-heavy-duty-pho-34sgxj2p`
- **1200 lb Steel Garden Dump Cart ($152.99):** `/go/garvee?cat=garden-dump-cart` → CJ Product Feed deep link (`17043079`) to `garvee-garden-dump-cart-1200-lb-pho-34sgizlu`
- **7.5×18 ft Heavy-Duty Mesh Dumpster Tarp ($87.99):** `/go/garvee?cat=dump-truck-tarp` → CJ Product Feed deep link (`17043079`) to `garvee-dump-truck-tarp-7-5x18-pth-33gqa7mx`
- **Heavy-Duty Stair-Climbing Hand Truck ($76.99):** `/go/garvee?cat=stair-hand-truck` → CJ Product Feed deep link (`17043079`) to `stair-climbing-cart-pis-00weep4f`

---

## Live Choice Home Warranty CJ Integration (PID `101952308` · CID `4593144`)

Choice Home Warranty (`$20/quote`) is configured out of the box in `wrangler.jsonc` (`vars.AFFILIATE_CHOICE_HOME_WARRANTY_URL`) and surfaced tastefully via `HomeWarrantyBox` (`getHomeWarrantyContextForGuide`) on remodel, cleanout, and homeowner guides under `/guides/$slug`:

- **Primary ("Avoid Unexpected Repairs", Link ID `12343503`, `$76.39` 3M EPC):** `/go/choice-home-warranty` → `https://www.tkqlhce.com/click-101952308-12343503-1783646658000?sid=<subid>`
- **Secondary ("Choice Home Warranty Home Page", Link ID `12337172`, `$54.84` 3M EPC):** `/go/choice-home-warranty?cat=homepage` → `https://www.tkqlhce.com/click-101952308-12337172-1783646681000?sid=<subid>`

---

## Live Amazon Associates Integration (Tag `findadumpster-20`)

Amazon Associates is configured in `wrangler.jsonc` (`vars.AFFILIATE_AMAZON_TAG = "findadumpster-20"`; set to `""` to disable) and rendered via `AmazonCleanoutGearBox` (`src/lib/amazon-gear.ts`) on eligible guide pages (`/guides/$slug`) and size guide pages (`/sizes`, `/sizes/$slug`):

- **Direct links only (no link cloaking):** Every Amazon link points directly to `https://www.amazon.com/s?k=<encodedQuery>&tag=<tag>` with `target="_blank" rel="sponsored noopener"` and NEVER routes through `/go/$partner`.
- **Zero cached prices, ratings, or images:** Cards use non-price spec badges (`6-mil contractor grade`, `ANSI cut-resistant`, `Driveway & load cover`, etc.) and clear Amazon CTAs (`Check price on Amazon`).
- **Verbatim disclosure:** `"As an Amazon Associate I earn from qualifying purchases."` appears in `AmazonCleanoutGearBox`, `Footer`, and `/disclosure`.

---

## Partner Environment Variables

Configure or override these in **Cloudflare Dashboard → Workers & Pages → Settings → Variables and Secrets** (or `wrangler.jsonc` / `.dev.vars` locally).

| Env Variable | Partner | Category | Network | Sub-ID Query Param | Signup URL |
|---|---|---|---|---|---|
| `AFFILIATE_ANGI_URL` | Angi (**Active**) | Dumpster + Project Pros | CJ Affiliate | `sid` | [angi.com/landing/affiliatepartners](https://www.angi.com/landing/affiliatepartners) / CJ (`7439025`) |
| `AFFILIATE_GARVEE_URL` | GARVEE (**Active**) | DIY Hauling Gear | CJ Affiliate | `sid` | CJ Affiliate (`7305404`, PID `101952308`) |
| `AFFILIATE_CHOICE_HOME_WARRANTY_URL` | Choice Home Warranty (**Active**) | Home Warranty | CJ Affiliate | `sid` | CJ Affiliate (`4593144`, PID `101952308`) |
| `AFFILIATE_AMAZON_TAG` | Amazon Associates (**Active**) | Cleanout Supplies (direct links) | Amazon Associates | `tag` (direct URL) | `findadumpster-20` (set `""` to disable) |
| `AFFILIATE_THUMBTACK_URL` | Thumbtack | Dumpster | Impact | `subId1` | [partnerships](https://www.thumbtack.com/content/partnerships) / Impact |
| `AFFILIATE_BARK_URL` | Bark | Dumpster | Awin | `clickref` | [bark.com/en/us/affiliates](https://www.bark.com/en/us/affiliates/) |
| `AFFILIATE_LOADUP_URL` | LoadUp | Junk removal | Awin | `clickref` | [goloadup.com/affiliate](https://goloadup.com/affiliate/) |
| `AFFILIATE_GOTJUNK_URL` | 1-800-GOT-JUNK? | Junk removal | CJ Affiliate | `sid` | [1800gotjunk.com/en-us/affiliate-program](https://www.1800gotjunk.com/en-us/affiliate-program) |
| `PAY_PER_CALL_PHONE` | Pay-Per-Call | Phone quote | Service Direct / eLocal / Angi | — | [servicedirect.com](https://servicedirect.com/pay-per-lead-affiliate-program/) / [developers.elocal.com](https://developers.elocal.com/affiliate-apis) |
| `PAY_PER_CALL_LABEL` | Optional button label | Phone quote | — | — | Defaults to `Call for Instant Quotes` |
| `PAY_PER_CALL_HOURS` | Optional subtitle | Phone quote | — | — | Defaults to `Local dumpster availability & fast pricing` |
| `PAY_PER_CALL_PARTNER` | Optional tracking tag | Phone quote | — | — | Defaults to `pay_per_call` |
| `MICROSOFT_UET_ID` | Microsoft Ads UET | Paid search conversion tracking | Microsoft Ads | — | Optional UET tag ID (loads `bat.js`, fires `call_click` and `affiliate_click`) |

---

## URL Templates & Sub-ID Attribution

Any `AFFILIATE_*_URL` may be either:
- A standard affiliate tracking URL or CJ deep link (e.g. `https://www.jdoqocy.com/click-101952308-17142837`), or
- A URL template containing optional placeholders:
  `{city}`, `{state}`, `{citySlug}`, `{stateSlug}`, `{zip}`, `{size}`, `{subid}`.

All placeholders are URL-encoded automatically by `buildPartnerTargetUrl()`.

If `{subid}` is not used in the template and the URL does not already define the partner's `subIdParam` (`subId1`, `sid`, or `clickref`), `/go/$partner` appends `<subIdParam>=[paid_<campaign>_]<placement>[_<category>]_<state>_<city-or-slug>_<size>yd` (truncated to 64 safe characters) so you can trace conversions by channel (paid vs. organic), page type, project category, size, and metro inside CJ / Impact / Awin. For CJ deep links containing `?url=...`, `sid` is automatically inserted **before** `url=` so CJ captures the sub-ID reliably.

---

## Zero-Leakage Display Rules

- **Before any partner env var is set (`usingFallbackDefaults = true`):** Public quote boxes display Thumbtack, Angi, and LoadUp pointing to public landing URLs so every button works cleanly while affiliate applications are under review. `ProjectProsBox` remains hidden.
- **Once at least one `AFFILIATE_*_URL` or `PAY_PER_CALL_PHONE` is configured:** Unconfigured partners are hidden automatically so no visitor traffic leaks to non-commissioned links.
- Direct free operator phone/website CTAs remain omitted from `OperatorCard`, `operator.$slug`, and `compare`.

---

## Click & Call Tracking

- **Paid search attribution (`fad_attr` cookie + Microsoft UET):** `AnalyticsTracker` captures `msclkid` and `utm_*` parameters on arrival into `sessionStorage` and a 30-day first-party `fad_attr` cookie. When `MICROSOFT_UET_ID` is configured, `bat.js` loads lazily (skipping localhost, bots, DNT, and `/admin`) and fires `call_click` and `affiliate_click` events.
- **Outbound clicks & bot defense (`/go/$partner` + `src/lib/go-guard.ts`):** Every internal partner quote link uses `rel="sponsored noopener"` (omitting `noreferrer` so browsers send a same-origin `Referer` header to Cloudflare WAF and `go-guard`, while `/go/$partner` responses keep `Referrer-Policy: no-referrer-when-downgrade`). The route enforces defense-in-depth before logging `affiliate_click` to D1 or redirecting:
  - `HEAD` → `405 Method Not Allowed` (`Allow: GET, POST`) without logging or redirecting.
  - Prefetch / prerender / preview headers (`Purpose`, `Sec-Purpose`, `X-Moz`) → `204 No Content` without logging or redirecting.
  - Empty `User-Agent`, known crawler/bot/HTTP-client/headless UAs, non-`document` `Sec-Fetch-Dest`, non-`navigate` `Sec-Fetch-Mode`, or non-HTML `Accept` → `403 Forbidden` without logging or redirecting.
  - Any other `GET`, whatever headers it carries → returns a brand-neutral `200` `noindex, nofollow`, `no-store` confirmation page with a `<form method="POST" action="/go/...">` button (no CJ destination URLs exposed, no D1 log). Scrapers forge `Sec-Fetch-*` and `Referer`, so a `GET` never redirects.
  - A visitor's ordinary click on a `/go/...` link is sent as a same-origin `POST` by `src/lib/go-click.ts` (installed in `AnalyticsTracker`). Middle and modified clicks stay `GET` and show the confirmation page.
  - Same-origin `POST` (`Sec-Fetch-Site: same-origin`, same-origin `Origin`, or same-origin `Referer`, with non-bot UA) → reads `fad_attr`, prefixes `subId` with `paid_<campaign>_` for paid visits, logs `affiliate_click` to D1 (partner, category, CJ `linkId`, placement `src`, city, state, size, slug, subId, `sourceBucket`, `paidCampaign`, `msclkid`, `utmCampaign`) and returns `303 See Other` with `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store, no-cache, must-revalidate`, and `Referrer-Policy: no-referrer-when-downgrade`.
  - Client-side GA4 (`PUBLIC_GA_MEASUREMENT_ID`, loaded once by `AnalyticsTracker` via `src/lib/analytics.ts`) fires `affiliate_click` once per click through `installAffiliateClickTracker()` (with partner, network, placement, category, city, state, size, slug, and source path), and `AmazonCleanoutGearBox` fires a single `affiliate_click` for direct Amazon links (`data-affiliate-tracked="1"`).
- **Call taps:** Clicking a `tel:` CTA fires GA4 `call_cta_click` once via `trackEvent()`, Microsoft UET `call_click` (when `MICROSOFT_UET_ID` is set), and sends a non-blocking `navigator.sendBeacon` to `POST /api/track-call`, storing a `call_click` event in D1 `events` with `sourceBucket` (`paid` / `organic`), `paidCampaign`, `msclkid`, and `utm_*`.
- **Reporting:** Inspect 24h / 7d / 30d totals, Paid vs. Organic splits, breakdowns by partner / Angi category / placement / city, active CJ link catalog, and recent events at `/admin/monetization`.

---

## Legal & Network Approval Pages

The footer links to four public trust and policy pages included in `/sitemap.xml`:
- `/about` — Editorial Methodology, Verification Standards & Promotional Compliance
- `/disclosure` — FTC Affiliate & Advertising Disclosure
- `/privacy` — Privacy Policy (analytics, third-party affiliate cookies)
- `/terms` — Terms of Use

---

## Local Verification

1. Copy `.dev.vars.example` → `.dev.vars` (`ADMIN_BYPASS=1` is enabled by default for local dev; `AFFILIATE_ANGI_URL` is pre-configured in `wrangler.jsonc`).
2. Run `bun run dev` and visit:
   - `/`, `/dumpster-rental/tx/houston`, `/services/roofing-dumpster-rental`, `/sizes/20-yard`, `/guides/dumpster-rental-vs-junk-removal` — verify `HeroQuoteCta`, interactive `PartnerQuoteBox`, `InlineQuoteStrip`, `JunkRemovalCallout`, `ProjectProsBox`, and `MobileMonetizationBar`.
   - Click a quote CTA on a page (sent as a same-origin `POST`) to verify `/go/angi?src=city&city=Houston&state=TX` returns `303` to `https://www.jdoqocy.com/click-101952308-17142837?sid=city_tx_houston`, and `/go/angi?cat=roofing&src=service_pros&slug=roofing-dumpster-rental` returns `303` to `https://www.anrdoezrs.net/click-101952308-17142826?sid=service_pros_roofing_roofing-dumpster-rental`.
   - Opening a `/go/...` URL directly (`GET`) shows the `200` confirmation page; submitting it (`POST`) returns `303` to CJ. Block outside hosts while testing these (for example Chromium's `--host-resolver-rules`), because CJ counts a followed redirect as a click.
   - `/admin/monetization` — verify Angi `Configured` badge, category breakdown, 30-link CJ catalog table, and logged click counts.
