# Monetization Setup (Affiliate Clickouts, Pay-Per-Call & Guide AdSense)

Find A Dumpster monetizes via three complementary channels configured purely with Cloudflare Workers environment variables / secrets (`src/lib/affiliates.ts`, `src/lib/affiliates.server.ts`):

1. **Affiliate Clickouts (`/go/$partner`)** — Outbound quote links to Thumbtack, Angi, Bark, LoadUp, and 1-800-GOT-JUNK?.
2. **Pay-Per-Call (`PAY_PER_CALL_PHONE`)** — Prominent call-for-quote buttons on hero sections, quote cards, header, and mobile sticky bars.
3. **Google AdSense (Guides Only)** — Loaded strictly on `/guides` and `/guides/$slug` via `ADSENSE_CLIENT` (`public/ads.txt`).

---

## Partner Environment Variables

Configure these in **Cloudflare Dashboard → Workers & Pages → Settings → Variables and Secrets** (or `.dev.vars` locally).

| Env Variable | Partner | Category | Network | Sub-ID Query Param | Signup URL |
|---|---|---|---|---|---|
| `AFFILIATE_THUMBTACK_URL` | Thumbtack | Dumpster | Impact | `subId1` | [partnerships](https://www.thumbtack.com/content/partnerships) / Impact |
| `AFFILIATE_ANGI_URL` | Angi | Dumpster | CJ Affiliate | `sid` | [angi.com/landing/affiliatepartners](https://www.angi.com/landing/affiliatepartners) / CJ (`7439025`) |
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
- A standard affiliate tracking URL or CJ deep link (e.g. `https://www.anrdoezrs.net/click-12345-67890?url=...`), or
- A URL template containing optional placeholders:
  `{city}`, `{state}`, `{citySlug}`, `{stateSlug}`, `{zip}`, `{size}`, `{subid}`.

All placeholders are URL-encoded automatically by `buildPartnerTargetUrl()`.

If `{subid}` is not used in the template and the URL does not already define the partner's `subIdParam` (`subId1`, `sid`, or `clickref`), `/go/$partner` appends `<subIdParam>=<placement>_<state>_<city-or-slug>_<size>yd` (truncated to 64 safe characters) so you can trace conversions by page type and metro inside Impact / CJ / Awin. For CJ deep links containing `?url=...`, `sid` is automatically inserted **before** `url=` so CJ captures the sub-ID reliably.

---

## Zero-Leakage Display Rules

- **Before any partner env var is set (`usingFallbackDefaults = true`):** Public quote boxes display Thumbtack, Angi, and LoadUp pointing to public landing URLs so every button works cleanly while affiliate applications are under review. `/admin` and `/admin/monetization` display an amber notice.
- **Once at least one `AFFILIATE_*_URL` or `PAY_PER_CALL_PHONE` is configured:** Unconfigured partners are hidden automatically so no visitor traffic leaks to non-commissioned links.
- Direct free operator phone/website CTAs are omitted from `OperatorCard`, `operator.$slug`, and `compare`.

---

## Click & Call Tracking

- **Outbound clicks:** Every link routes through `/go/$partner`, which records an `affiliate_click` event in D1 `events` (with partner, placement `src`, city, state, size, slug, subId) and issues a `302` redirect with `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`. Client-side GA4 also fires `affiliate_click`.
- **Call taps:** Clicking a `tel:` CTA fires GA4 `call_cta_click` and sends a non-blocking `navigator.sendBeacon` to `POST /api/track-call`, storing a `call_click` event in D1 `events`.
- **Reporting:** Inspect 24h / 7d / 30d totals, breakdowns by partner/placement/city, and recent events at `/admin/monetization`.

---

## Legal & Network Approval Pages

The footer links to three public policy pages included in `/sitemap.xml`:
- `/disclosure` — FTC Affiliate & Advertising Disclosure
- `/privacy` — Privacy Policy (analytics, third-party affiliate cookies, AdSense)
- `/terms` — Terms of Use

---

## Local Verification

1. Add test values in `.dev.vars`:
   ```
   ADMIN_BYPASS=1
   AFFILIATE_THUMBTACK_URL="https://example.com/thumbtack?city={city}&st={state}"
   PAY_PER_CALL_PHONE="(800) 555-0199"
   ```
2. Run `bun run dev` and visit:
   - `/` and `/dumpster-rental/tx/houston` — verify `PartnerQuoteBox`, `OperatorCard`, and `MobileMonetizationBar`
   - `/go/thumbtack?src=city&city=Houston&state=TX` — verify `302` redirect + `subId1` appended
   - `/guides/dumpster-size-guide` — verify AdSense script loads (and is absent on `/`, `/search`, `/operator/*`, `/dumpster-rental/*`)
   - `/admin/monetization` — verify env status badges and logged click/call counts.
