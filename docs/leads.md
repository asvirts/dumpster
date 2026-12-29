# Quote requests and pay-by-link leads

Visitors send one quote request. It is offered to nearby operators by email with the contact details hidden. The first operator to pay gets it, and nobody else does. Operators need no account. The design follows Gutter Done's.

## Where the form shows

`LeadForm` renders on a city page when at least one operator there can receive offers, and on an operator page when that operator can. Everywhere else the partner (Angi) box stays the only quote option. "Can receive offers" means published, not a demo or broker, not opted out, and with an email (`lead_notify_email`, else `email`).

## Flow

1. `POST /api/leads` checks the form, saves the lead, emails operators, then emails the visitor and `ADMIN_NOTIFY_EMAIL`.
2. **Round 1** (at once): up to 3 operators serving the city. On an operator page, that operator is first.
3. **Round 2** (after 24 hours, or at once if round 1 finds nobody): up to 3 more, including those based within 50 miles.
4. **Close** (24 hours after round 2): the visitor is told nobody took it.
5. An operator opens `/unlock/<token>`, sees the job, and pays by Stripe Checkout. The operator gets the contact details on the page and by email, and the visitor is told who has the request.
6. A payment that arrives after someone else's, or after the lead closed, is refunded automatically.

The hourly cron in `wrangler.jsonc` runs steps 3 and 4. Price, rounds and limits are in `src/lib/leads/config.ts`.

## Rules worth knowing

- Leads without `consent_at` (all leads from before this form) are never offered.
- Requests with a throwaway email or several links are saved with a `Held:` admin note and not offered.
- Limits: 5 requests per IP per hour, one per email and city per day, 3 offers per inbox per day, one offer per inbox per lead.
- Offer emails never contain the visitor's name, phone, email or notes.
- Offer emails carry a postal address and one-click unsubscribe. Without `BUSINESS_POSTAL_ADDRESS` the form is hidden and no offers go out (a form already open can still save a request and send its confirmation).
- `/unlock/*` URLs are credentials: no analytics loads there, and pages are `no-store`, `noindex` and never sent as a referrer.
- The Stripe account is shared with other sites. The webhook ignores sessions whose `metadata.kind` is not `dumpster_lead_unlock`.
- If the form's consent text changes, change `/privacy` with it.

## Lead status

`new` → `offered` → `unlocked` (sold) or `closed`. Offers: `sent` → `paid`, `lost` or `refunded`.

## Settings

| Name | Kind | Purpose |
|---|---|---|
| `BUSINESS_POSTAL_ADDRESS` | var | Footer of offer emails; also turns the form and new offers on or off |
| `RESEND_API_KEY` | secret | Sends all emails, from `leads@findadumpster.net` |
| `ADMIN_NOTIFY_EMAIL` | secret | New-lead and sold alerts |
| `STRIPE_SECRET_KEY` | secret | Checkout and refunds |
| `STRIPE_WEBHOOK_SECRET` | secret | `/api/stripe/webhook`: `checkout.session.completed`, `checkout.session.async_payment_succeeded` |
