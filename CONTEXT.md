# Find A Dumpster

Local dumpster rental directory, sizing/permit education hub, and partner quote comparison site. Visitors compare local operators, pricing ranges, and municipal permit rules, then connect with partner marketplaces or phone quote lines.

## Language

**Operator**:
A dumpster rental company listed in the directory.
_Avoid_: provider, vendor, company, listing (use “listing” only for the public profile page)

**Seeker**:
A visitor researching dumpster rentals or requesting partner quotes.
_Avoid_: customer, user, shopper

**Partner**:
An external marketplace or pay-per-call network integrated for quote monetization (e.g., Thumbtack, Angi, Bark, LoadUp, 1-800-GOT-JUNK?, Service Direct, eLocal).
_Avoid_: advertiser (except in formal legal/FTC disclosure copy)

**Lead**:
One quote request sent through the on-site form.
_Avoid_: inquiry, ticket, job

**Offer**:
A lead shown to one operator with the contact details hidden, through a private unlock link.

**Unlock**:
An operator paying once to get a lead's contact details, exclusively.

**Go redirect (`/go/$partner`)**:
The server-side outbound affiliate redirect that appends sub-ID attribution and logs clicks to `events`.

**Pay-per-call**:
A dedicated tracking phone number (`PAY_PER_CALL_PHONE`) for instant phone quote requests, logged via `/api/track-call`.

**Guides**:
Evergreen markdown educational articles under `/guides` (the only pages that load Google AdSense).
