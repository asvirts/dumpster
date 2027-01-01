/**
 * SEO Colony Internal Link Router — Wave 2.
 *
 * Strategy: Ranking informational/utility guides ("colonies") earn clicks and
 * generate page-level authority. Rather than diluting that equity across 50+
 * random cities or only linking to /search, route 5 focused Wave 2 priority
 * city money pages + 2–3 topic-matched size money pages from every guide.
 *
 * Monthly rotation: Once a priority city breaks Top 5 in GSC/Bing, swap it out
 * of WAVE_2_CITY_TARGETS for the next striking-distance city in D1.
 */

export interface ColonyLinkTarget {
  /** Internal path on findadumpster.net */
  href: string;
  /** Descriptive anchor text matching buyer search intent */
  anchor: string;
  /** Short context note shown beneath or beside the link */
  note: string;
}

export interface GuideColonyPlan {
  wave: string;
  heading: string;
  intro: string;
  cities: ColonyLinkTarget[];
  sizes: ColonyLinkTarget[];
}

export const COLONY_WAVE = 'wave-2-2027-q1';

/**
 * Verified Wave 2 priority cities present in seed/*.sql (guaranteed live in D1).
 * Pairs GSC striking-distance metros (Philadelphia, Providence, Tampa, San Francisco,
 * Washington DC) with top commercial roll-off metros so internal authority stays focused.
 */
export const WAVE_2_CITY_TARGETS: readonly ColonyLinkTarget[] = [
  {
    href: '/dumpster-rental/pa/philadelphia',
    anchor: 'Philadelphia, PA dumpster rental',
    note: 'Philly rowhome, remodel & right-of-way permit roll-offs',
  },
  {
    href: '/dumpster-rental/ri/providence',
    anchor: 'Providence, RI dumpster rental',
    note: 'Local Rhode Island haulers, driveway sizes & dump fees',
  },
  {
    href: '/dumpster-rental/fl/tampa',
    anchor: 'Tampa, FL dumpster rental',
    note: 'Bay-area cleanout, roofing & storm debris containers',
  },
  {
    href: '/dumpster-rental/ca/san-francisco',
    anchor: 'San Francisco, CA dumpster rental',
    note: 'Bay Area narrow-street bins, C&D rules & permit notes',
  },
  {
    href: '/dumpster-rental/dc/washington',
    anchor: 'Washington, DC dumpster rental',
    note: 'DC metro haulers, DDOT street permits & flat-rate quotes',
  },
  {
    href: '/dumpster-rental/tx/houston',
    anchor: 'Houston, TX dumpster rental',
    note: 'Compare local roll-off haulers & 10–40 yd rates',
  },
  {
    href: '/dumpster-rental/tx/dallas',
    anchor: 'Dallas, TX dumpster rental',
    note: 'Local DFW driveway & construction roll-offs',
  },
  {
    href: '/dumpster-rental/az/phoenix',
    anchor: 'Phoenix, AZ dumpster rental',
    note: 'Valley heavy-debris & cleanout haulers',
  },
  {
    href: '/dumpster-rental/ny/new-york',
    anchor: 'New York, NY dumpster rental',
    note: 'NYC borough roll-offs, DOT street permits & C&D rates',
  },
  {
    href: '/dumpster-rental/wa/seattle',
    anchor: 'Seattle, WA dumpster rental',
    note: 'Puget Sound remodel bins, transfer fees & street permits',
  },
] as const;

export const COLONY_CITY_TARGETS = WAVE_2_CITY_TARGETS;

const SIZE_TARGETS = {
  '10-yard': {
    href: '/sizes/10-yard',
    anchor: '10-yard dumpster dimensions & cost',
    note: 'Best for tight driveways, concrete, dirt & small cleanouts',
  },
  '12-yard': {
    href: '/sizes/12-yard',
    anchor: '12-yard dumpster specs & pricing',
    note: 'Driveway-friendly middle ground (~3.5–4 pickup loads)',
  },
  '15-yard': {
    href: '/sizes/15-yard',
    anchor: '15-yard dumpster dimensions & cost',
    note: 'Ideal for kitchen remodels, flooring & deck tear-outs',
  },
  '20-yard': {
    href: '/sizes/20-yard',
    anchor: '20-yard dumpster dimensions & cost',
    note: 'Most popular size for roofs, cleanouts & multi-room remodels',
  },
  '30-yard': {
    href: '/sizes/30-yard',
    anchor: '30-yard dumpster dimensions & cost',
    note: 'High-wall container for whole-house remodels & estate cleanouts',
  },
  '4-yard': {
    href: '/sizes/4-yard',
    anchor: '4-yard commercial dumpster cost',
    note: 'Weekly front-load pickup for small offices & restaurants',
  },
  '6-yard': {
    href: '/sizes/6-yard',
    anchor: '6-yard commercial dumpster cost',
    note: 'Mid-size front-load bin for retail & 25–50 unit properties',
  },
  '8-yard': {
    href: '/sizes/8-yard',
    anchor: '8-yard commercial dumpster cost',
    note: 'Largest standard front-load commercial waste bin',
  },
} as const satisfies Record<string, ColonyLinkTarget>;

type SizeTargetKey = keyof typeof SIZE_TARGETS;

function stableSlugHash(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function selectSizesForGuide(guideSlug: string): ColonyLinkTarget[] {
  const s = guideSlug.trim().toLowerCase();
  let keys: SizeTargetKey[];

  if (s.includes('commercial')) {
    keys = ['4-yard', '6-yard', '8-yard'];
  } else if (
    s.includes('concrete') ||
    s.includes('driveway') ||
    s.includes('weight-limit') ||
    s.includes('trailer')
  ) {
    keys = ['10-yard', '12-yard', '20-yard'];
  } else if (s.includes('kitchen') || s.includes('deck') || s.includes('yard-waste')) {
    keys = ['15-yard', '20-yard', '10-yard'];
  } else if (s.includes('roof') || s.includes('estate')) {
    keys = ['20-yard', '30-yard', '15-yard'];
  } else if (
    s.includes('mattress') ||
    s.includes('furniture') ||
    s.includes('electronic') ||
    s.includes('tv') ||
    s.includes('tire') ||
    s.includes('paint') ||
    s.includes('appliance') ||
    s.includes('bagster')
  ) {
    keys = ['10-yard', '15-yard', '20-yard'];
  } else {
    keys = ['10-yard', '20-yard', '30-yard'];
  }

  return keys.map((k) => SIZE_TARGETS[k]);
}

/**
 * Pick 5 concentrated Wave 2 cities + 3 topically matched size money pages for a guide.
 * Deterministic hashing ensures every Wave 2 metro receives balanced equity across guides
 * while capping outbound internal links per page so PageRank is not diluted.
 */
export function getColonyTargetsForGuide(guideSlug: string): GuideColonyPlan {
  const normalized = guideSlug.trim().toLowerCase();
  const total = WAVE_2_CITY_TARGETS.length;
  const start = stableSlugHash(normalized) % total;
  const count = 5;

  const cities: ColonyLinkTarget[] = [];
  for (let i = 0; i < count; i++) {
    cities.push(WAVE_2_CITY_TARGETS[(start + i * 2) % total]);
  }

  return {
    wave: COLONY_WAVE,
    heading: 'Compare Local Dumpster Prices & Roll-Off Sizes',
    intro:
      'Pricing, landfill weight caps, and prohibited-item fees vary by county transfer station. Check current local hauler rates or exact container dimensions below:',
    cities,
    sizes: selectSizesForGuide(normalized),
  };
}
