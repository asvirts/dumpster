/** Knobs for the pay-by-link lead system. See docs/leads.md. */
export const leadConfig = {
  /** One-time price for an exclusive lead. */
  priceCents: 2500,
  /** Operators emailed per round. */
  operatorsPerRound: 3,
  /** Round 1: operators serving the city. Round 2: also operators based within `radiusMiles`. */
  maxRounds: 2,
  radiusMiles: 50,
  hoursBetweenRounds: 24,
  /** After the last round, wait this long, then tell the visitor and close the request. */
  hoursBeforeGivingUp: 24,
  /** Offer emails one inbox can get per day. */
  maxOffersPerInboxPerDay: 3,
  /** The hourly job leaves older leads alone. */
  maxLeadAgeDays: 10,
  rateLimitPerHour: 5,
  duplicateWindowHours: 24,
  /** Not a secret: only avoids storing raw IPs. */
  ipHashSalt: 'findadumpster-leads-v1',
} as const;

/** Shown next to the form's checkbox. The privacy page says the same thing. */
export const LEAD_CONSENT_TEXT =
  'I agree that Find A Dumpster may share my request with one local dumpster company, which may pay Find A Dumpster for it, and that they may call, text or email me about my project. Free quotes, no obligation.';

export const TIMELINES = [
  { id: 'asap', label: 'As soon as possible' },
  { id: 'this-week', label: 'This week' },
  { id: 'two-weeks', label: 'In the next 2 weeks' },
  { id: 'planning', label: 'Just planning' },
] as const;
