/**
 * Amazon Associates cleanout & dumpster-prep gear catalog and helpers.
 *
 * Compliance invariants (Amazon Associates Operating Agreement):
 * - Direct links ONLY (`https://www.amazon.com/s?k=<query>&tag=<tag>`). Never route through `/go/*`.
 * - Zero hardcoded dollar prices, star ratings, review counts, or scraped Amazon images.
 * - Verbatim disclosure: "As an Amazon Associate I earn from qualifying purchases."
 */

export const AMAZON_ASSOCIATES_DISCLOSURE =
  'As an Amazon Associate I earn from qualifying purchases.';

export const AMAZON_BROWSE_DEFAULT_QUERY =
  'dumpster cleanout supplies contractor bags work gloves';

const AMAZON_TAG_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/i;

export type AmazonCleanoutGearId =
  | 'contractor-bags'
  | 'demo-gloves-masks'
  | 'poly-tarp-bungees'
  | 'wrecking-pry-bar'
  | 'moving-straps'
  | 'magnetic-sweeper';

export type AmazonCleanoutGearEntry = {
  id: AmazonCleanoutGearId;
  name: string;
  badge: string;
  blurb: string;
  query: string;
  ctaLabel: string;
};

export const AMAZON_CLEANOUT_GEAR: Record<AmazonCleanoutGearId, AmazonCleanoutGearEntry> = {
  'contractor-bags': {
    id: 'contractor-bags',
    name: 'Heavy-Duty 6-Mil Contractor Cleanup Bags (42–55 Gal)',
    badge: '6-mil contractor grade',
    blurb:
      'Puncture-resistant 6-mil polyethylene bags built for sharp lumber scraps, drywall chunks, nails, and bulky cleanout debris.',
    query: '6 mil contractor cleanup bags 42 55 gallon heavy duty',
    ctaLabel: 'Check price on Amazon',
  },
  'demo-gloves-masks': {
    id: 'demo-gloves-masks',
    name: 'Cut-Resistant Work Gloves & N95 Dust Respirators',
    badge: 'ANSI cut-resistant',
    blurb:
      'Shield hands and lungs from splinters, rusty nails, insulation fibers, and fine drywall or concrete dust while loading.',
    query: 'ANSI cut resistant work gloves N95 dust masks demolition',
    ctaLabel: 'Check price on Amazon',
  },
  'poly-tarp-bungees': {
    id: 'poly-tarp-bungees',
    name: 'Heavy-Duty Waterproof Poly Tarp & Bungee Cords',
    badge: 'Driveway & load cover',
    blurb:
      'Cover open roll-off loads overnight to block rain weight surcharges and protect driveways from scuffed debris.',
    query: 'heavy duty waterproof poly tarp bungee cords dumpster cover',
    ctaLabel: 'Check price on Amazon',
  },
  'wrecking-pry-bar': {
    id: 'wrecking-pry-bar',
    name: 'Forged Steel Wrecking Bar & Demolition Pry Bar Set',
    badge: 'Forged steel teardown',
    blurb:
      'Pull nails, break down cabinets, pry deck boards, and flatten bulky wood so debris packs tightly inside your bin.',
    query: 'forged steel wrecking bar demolition pry bar set',
    ctaLabel: 'Check price on Amazon',
  },
  'moving-straps': {
    id: 'moving-straps',
    name: 'Heavy-Duty Lifting & Moving Straps',
    badge: 'Appliance & furniture lift',
    blurb:
      'Two-person ergonomic lifting straps for hauling heavy appliances, dressers, and basement or garage cleanout loads.',
    query: 'heavy duty forearm lifting moving straps furniture appliances',
    ctaLabel: 'Check price on Amazon',
  },
  'magnetic-sweeper': {
    id: 'magnetic-sweeper',
    name: 'Rolling Magnetic Nail Sweeper',
    badge: 'Roof & deck nail cleanup',
    blurb:
      'Sweep driveways, lawns, and walkways after roof tear-offs and deck demos to catch stray nails before they puncture tires.',
    query: 'rolling magnetic nail sweeper driveway roofing cleanup',
    ctaLabel: 'Check price on Amazon',
  },
};

export const AMAZON_CLEANOUT_GEAR_ORDER: readonly AmazonCleanoutGearId[] = [
  'contractor-bags',
  'poly-tarp-bungees',
  'demo-gloves-masks',
  'wrecking-pry-bar',
  'moving-straps',
  'magnetic-sweeper',
];

const AMAZON_ROOF_DECK_RE = /(?:roof|shingle|deck|tear[-_\s]?off|siding|nail|fenc)/;
const AMAZON_CONCRETE_YARD_RE =
  /(?:concrete|masonry|brick|asphalt|slab|(?<![0-9][-_\s])(?<![0-9])\byard\b|backyard|brush|dirt|soil|mulch|land[-_\s]?clear|tree|stump|sod|garden|landscap)/;
const AMAZON_REMODEL_DEMO_RE =
  /(?:remodel|kitchen|bath|drywall|cabinet|teardown|demolition|\bdemo\b|construction)/;
const AMAZON_CLEANOUT_RE =
  /(?:estate|garage|basement|attic|cleanout|clean[-_\s]?out|household|residential|junk|mattress|furniture|moving|bagster|\btv\b)/;

export function isAmazonCleanoutGearId(
  value: string | undefined,
): value is AmazonCleanoutGearId {
  return Boolean(
    value && Object.prototype.hasOwnProperty.call(AMAZON_CLEANOUT_GEAR, value),
  );
}

/**
 * Resolve the configured Amazon Associates tag from Worker env vars.
 * Returns `null` when unset, explicitly set to `""`, or malformed so Amazon UI renders nothing.
 */
export function resolveAmazonTag(
  envMap: { AFFILIATE_AMAZON_TAG?: string } = {},
): string | null {
  const raw = envMap.AFFILIATE_AMAZON_TAG;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !AMAZON_TAG_RE.test(trimmed)) return null;
  return trimmed;
}

/**
 * Build a direct, uncloaked Amazon search URL with the Associates tracking tag.
 */
export function buildAmazonSearchUrl(query: string, tag: string): string {
  const cleanQuery = query.trim().replace(/\s+/g, ' ');
  const cleanTag = tag.trim();
  if (!cleanQuery) {
    throw new Error('Amazon search query must be non-empty');
  }
  if (!cleanTag || !AMAZON_TAG_RE.test(cleanTag)) {
    throw new Error('Invalid Amazon Associates tag');
  }
  const url = new URL('https://www.amazon.com/s');
  url.searchParams.set('k', cleanQuery);
  url.searchParams.set('tag', cleanTag);
  return url.toString();
}

/**
 * Select context-matched Amazon cleanout & prep gear based on a guide slug, project, or debris hint.
 */
export function getAmazonCleanoutGearForContext(
  hint?: string,
  limit = 3,
): AmazonCleanoutGearEntry[] {
  const capped = Math.max(0, Math.floor(limit));
  if (capped === 0) return [];

  const normalized = hint?.trim().toLowerCase() ?? '';
  let preferred: readonly AmazonCleanoutGearId[];

  if (normalized && AMAZON_ROOF_DECK_RE.test(normalized)) {
    preferred = ['magnetic-sweeper', 'wrecking-pry-bar', 'demo-gloves-masks'];
  } else if (normalized && AMAZON_CONCRETE_YARD_RE.test(normalized)) {
    preferred = ['contractor-bags', 'poly-tarp-bungees', 'demo-gloves-masks'];
  } else if (normalized && AMAZON_REMODEL_DEMO_RE.test(normalized)) {
    preferred = ['wrecking-pry-bar', 'contractor-bags', 'demo-gloves-masks'];
  } else if (normalized && AMAZON_CLEANOUT_RE.test(normalized)) {
    preferred = ['contractor-bags', 'moving-straps', 'demo-gloves-masks'];
  } else {
    preferred = ['contractor-bags', 'poly-tarp-bungees', 'demo-gloves-masks'];
  }

  const seen = new Set<AmazonCleanoutGearId>();
  const ordered: AmazonCleanoutGearEntry[] = [];
  for (const id of [...preferred, ...AMAZON_CLEANOUT_GEAR_ORDER]) {
    if (seen.has(id)) continue;
    seen.add(id);
    ordered.push(AMAZON_CLEANOUT_GEAR[id]);
    if (ordered.length >= capped) break;
  }
  return ordered;
}
