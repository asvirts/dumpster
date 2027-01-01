/**
 * Verified CJ Affiliate links for Angi (Advertiser CID 7439025, Publisher PID 101952308).
 *
 * Only categories relevant to dumpster rental, cleanout, remodeling, roofing, concrete,
 * yard/tree, restoration, and moving visitors are included so CTR and EPC stay high
 * without diluting site relevance. Public labels, CTAs, and blurbs omit partner brand names.
 */

export const ANGI_CJ_PUBLISHER_ID = '101952308';
export const ANGI_CJ_ADVERTISER_ID = '7439025';
export const ANGI_WASTE_REMOVAL_CJ_URL =
  'https://www.jdoqocy.com/click-101952308-17142837';

export type AngiCategoryId =
  | 'waste'
  | 'siding'
  | 'cabinetry'
  | 'paving'
  | 'painting'
  | 'decks'
  | 'doors'
  | 'moving'
  | 'fences'
  | 'plumbing'
  | 'roofing'
  | 'foundations'
  | 'cleaning'
  | 'remodeling'
  | 'drywall'
  | 'concrete'
  | 'electrical'
  | 'builders'
  | 'handyman'
  | 'garage'
  | 'flooring'
  | 'windows'
  | 'tree'
  | 'landscaping'
  | 'gutters'
  | 'asbestos_mold'
  | 'water_damage'
  | 'fire_damage'
  | 'countertops'
  | 'general';

export type AngiCategoryEntry = {
  id: AngiCategoryId;
  cjLinkId: string;
  cjName: string;
  clickUrl: string;
  epc3m: string;
  epc7d: string;
  mobileOptimized: boolean;
  /** Public brand-free title shown on cards */
  publicLabel: string;
  /** Short public CTA button label */
  ctaLabel: string;
  /** Concise 1-sentence public description */
  blurb: string;
  /** Short badge tag */
  badge: string;
};

export const ANGI_CATEGORY_CATALOG: Record<AngiCategoryId, AngiCategoryEntry> = {
  waste: {
    id: 'waste',
    cjLinkId: '17142837',
    cjName: 'Waste Material Removal',
    clickUrl: 'https://www.jdoqocy.com/click-101952308-17142837',
    epc3m: '$17.41',
    epc7d: 'N/A',
    mobileOptimized: true,
    publicLabel: 'Waste & Debris Removal',
    ctaLabel: 'Compare Hauling Quotes',
    blurb: 'Match with prescreened local waste removal and hauling pros by ZIP code.',
    badge: 'Primary match',
  },
  siding: {
    id: 'siding',
    cjLinkId: '17344214',
    cjName: 'Siding',
    clickUrl: 'https://www.tkqlhce.com/click-101952308-17344214',
    epc3m: '$450.65',
    epc7d: 'N/A',
    mobileOptimized: true,
    publicLabel: 'Siding & Exterior Trim',
    ctaLabel: 'Compare Siding Quotes',
    blurb: 'Get matched with local siding replacement, repair, and exterior trim pros.',
    badge: 'Exterior pros',
  },
  cabinetry: {
    id: 'cabinetry',
    cjLinkId: '17344206',
    cjName: 'Cabinetry',
    clickUrl: 'https://www.dpbolvw.net/click-101952308-17344206',
    epc3m: '$444.19',
    epc7d: 'N/A',
    mobileOptimized: true,
    publicLabel: 'Cabinetry & Finish Carpentry',
    ctaLabel: 'Compare Cabinetry Quotes',
    blurb: 'Find top-rated carpenters and kitchen cabinet installers after your tear-out.',
    badge: 'Kitchen & trim',
  },
  paving: {
    id: 'paving',
    cjLinkId: '17344204',
    cjName: 'Paving',
    clickUrl: 'https://www.jdoqocy.com/click-101952308-17344204',
    epc3m: '$363.62',
    epc7d: 'N/A',
    mobileOptimized: true,
    publicLabel: 'Driveway & Patio Paving',
    ctaLabel: 'Compare Paving Quotes',
    blurb: 'Compare quotes from local driveway, walkway, asphalt, and patio paving crews.',
    badge: 'Driveways & patios',
  },
  painting: {
    id: 'painting',
    cjLinkId: '17344185',
    cjName: 'Painting',
    clickUrl: 'https://www.tkqlhce.com/click-101952308-17344185',
    epc3m: '$350.03',
    epc7d: 'N/A',
    mobileOptimized: true,
    publicLabel: 'Interior & Exterior Painting',
    ctaLabel: 'Compare Painting Quotes',
    blurb: 'Finish a cleanout or remodel fast with quotes from vetted local painters.',
    badge: 'Finishing pros',
  },
  decks: {
    id: 'decks',
    cjLinkId: '17297375',
    cjName: 'Decks',
    clickUrl: 'https://www.tkqlhce.com/click-101952308-17297375',
    epc3m: '$237.85',
    epc7d: '$0.00',
    mobileOptimized: true,
    publicLabel: 'Deck Builders & Replacement',
    ctaLabel: 'Compare Deck Quotes',
    blurb: 'Tearing out an old deck? Compare free quotes from prescreened local deck builders.',
    badge: 'Outdoor build',
  },
  doors: {
    id: 'doors',
    cjLinkId: '17142839',
    cjName: 'Doors',
    clickUrl: 'https://www.kqzyfj.com/click-101952308-17142839',
    epc3m: '$162.10',
    epc7d: '$0.00',
    mobileOptimized: true,
    publicLabel: 'Door Install & Replacement',
    ctaLabel: 'Compare Door Quotes',
    blurb: 'Compare installation and replacement quotes for entry, patio, and interior doors.',
    badge: 'Install pros',
  },
  moving: {
    id: 'moving',
    cjLinkId: '17141190',
    cjName: 'Moving (instate, outstate, & piano)',
    clickUrl: 'https://www.kqzyfj.com/click-101952308-17141190',
    epc3m: '$85.63',
    epc7d: '$8.46',
    mobileOptimized: false,
    publicLabel: 'Local & Long-Distance Movers',
    ctaLabel: 'Compare Moving Quotes',
    blurb: 'Clearing out before a move? Compare quotes from top-rated moving companies.',
    badge: 'Moving cleanout',
  },
  fences: {
    id: 'fences',
    cjLinkId: '17297358',
    cjName: 'Fences',
    clickUrl: 'https://www.kqzyfj.com/click-101952308-17297358',
    epc3m: '$73.61',
    epc7d: '$59.69',
    mobileOptimized: true,
    publicLabel: 'Fence Installation & Repair',
    ctaLabel: 'Compare Fence Quotes',
    blurb: 'Replacing worn wood, vinyl, or chain-link fencing? Get competing local quotes.',
    badge: 'Yard & perimeter',
  },
  plumbing: {
    id: 'plumbing',
    cjLinkId: '17141194',
    cjName: 'Plumbing',
    clickUrl: 'https://www.anrdoezrs.net/click-101952308-17141194',
    epc3m: '$59.37',
    epc7d: '$2.00',
    mobileOptimized: false,
    publicLabel: 'Licensed Plumbers',
    ctaLabel: 'Compare Plumbing Quotes',
    blurb: 'Need fixture rough-ins or pipe updates during a bath or kitchen gut-out?',
    badge: 'Kitchen & bath',
  },
  roofing: {
    id: 'roofing',
    cjLinkId: '17142826',
    cjName: 'Roofing',
    clickUrl: 'https://www.anrdoezrs.net/click-101952308-17142826',
    epc3m: '$58.94',
    epc7d: '$56.64',
    mobileOptimized: true,
    publicLabel: 'Roofing Contractors',
    ctaLabel: 'Compare Roofing Quotes',
    blurb: 'Compare quotes from local roofers. Many include shingle tear-off and disposal.',
    badge: 'Roof tear-off',
  },
  foundations: {
    id: 'foundations',
    cjLinkId: '17252545',
    cjName: 'Foundations',
    clickUrl: 'https://www.jdoqocy.com/click-101952308-17252545',
    epc3m: '$50.42',
    epc7d: '$15.39',
    mobileOptimized: true,
    publicLabel: 'Foundation Contractors',
    ctaLabel: 'Compare Foundation Quotes',
    blurb: 'Get matched with local foundation pouring, slab prep, and repair specialists.',
    badge: 'Structural',
  },
  cleaning: {
    id: 'cleaning',
    cjLinkId: '17142832',
    cjName: 'Cleaning & Maid Services',
    clickUrl: 'https://www.jdoqocy.com/click-101952308-17142832',
    epc3m: '$44.31',
    epc7d: '$11.80',
    mobileOptimized: true,
    publicLabel: 'Deep Cleaning & Move-Out Pros',
    ctaLabel: 'Compare Cleaning Quotes',
    blurb: 'Book a post-cleanout, estate turnover, or post-remodel deep clean nearby.',
    badge: 'Post-cleanout',
  },
  remodeling: {
    id: 'remodeling',
    cjLinkId: '17142833',
    cjName: 'Additions & Remodeling',
    clickUrl: 'https://www.tkqlhce.com/click-101952308-17142833',
    epc3m: '$42.51',
    epc7d: '$3.27',
    mobileOptimized: true,
    publicLabel: 'Remodeling & Additions Pros',
    ctaLabel: 'Compare Remodel Quotes',
    blurb: 'Compare quotes for kitchen, bath, single-room, or full-home remodeling.',
    badge: 'General remodel',
  },
  drywall: {
    id: 'drywall',
    cjLinkId: '17258961',
    cjName: 'Drywall & Plaster',
    clickUrl: 'https://www.jdoqocy.com/click-101952308-17258961',
    epc3m: '$41.76',
    epc7d: '$0.00',
    mobileOptimized: true,
    publicLabel: 'Drywall & Plaster Pros',
    ctaLabel: 'Compare Drywall Quotes',
    blurb: 'Hang, tape, and finish new walls after demo or interior gut-outs.',
    badge: 'Interior rebuild',
  },
  concrete: {
    id: 'concrete',
    cjLinkId: '17297376',
    cjName: 'Concrete',
    clickUrl: 'https://www.kqzyfj.com/click-101952308-17297376',
    epc3m: '$12.71',
    epc7d: '$0.00',
    mobileOptimized: true,
    publicLabel: 'Concrete Contractors',
    ctaLabel: 'Compare Concrete Quotes',
    blurb: 'Compare local pros for slab demo, walkways, garage floors, and fresh pours.',
    badge: 'Heavy masonry',
  },
  electrical: {
    id: 'electrical',
    cjLinkId: '17142831',
    cjName: 'Electrical',
    clickUrl: 'https://www.tkqlhce.com/click-101952308-17142831',
    epc3m: '$12.42',
    epc7d: '$4.53',
    mobileOptimized: true,
    publicLabel: 'Licensed Electricians',
    ctaLabel: 'Compare Electrician Quotes',
    blurb: 'Handle wiring, panel upgrades, and lighting during open-wall remodels.',
    badge: 'Remodel trade',
  },
  builders: {
    id: 'builders',
    cjLinkId: '17219562',
    cjName: 'Custom Home Builders',
    clickUrl: 'https://www.jdoqocy.com/click-101952308-17219562',
    epc3m: '$11.26',
    epc7d: 'N/A',
    mobileOptimized: true,
    publicLabel: 'Custom Builders & Additions',
    ctaLabel: 'Compare Builder Quotes',
    blurb: 'Compare contractors for ground-up builds, major additions, and structural work.',
    badge: 'New builds',
  },
  handyman: {
    id: 'handyman',
    cjLinkId: '17141193',
    cjName: 'Handyman Services',
    clickUrl: 'https://www.dpbolvw.net/click-101952308-17141193',
    epc3m: '$1.46',
    epc7d: '$8.41',
    mobileOptimized: false,
    publicLabel: 'Local Handyman Services',
    ctaLabel: 'Compare Handyman Quotes',
    blurb: 'Need punch-list repairs, fixture swaps, or small tear-out help around the house?',
    badge: 'Small projects',
  },
  garage: {
    id: 'garage',
    cjLinkId: '17219567',
    cjName: 'Garage Builders',
    clickUrl: 'https://www.tkqlhce.com/click-101952308-17219567',
    epc3m: '$1.35',
    epc7d: 'N/A',
    mobileOptimized: true,
    publicLabel: 'Garage Builders',
    ctaLabel: 'Compare Garage Quotes',
    blurb: 'Replacing a detached garage or framing a new bay after demo?',
    badge: 'Structures',
  },
  flooring: {
    id: 'flooring',
    cjLinkId: '17307735',
    cjName: 'Flooring & Carpet',
    clickUrl: 'https://www.kqzyfj.com/click-101952308-17307735',
    epc3m: '$0.96',
    epc7d: '$0.00',
    mobileOptimized: true,
    publicLabel: 'Flooring & Carpet Installers',
    ctaLabel: 'Compare Flooring Quotes',
    blurb: 'Compare quotes for hardwood, tile, vinyl, laminate, and carpet replacement.',
    badge: 'Flooring tear-out',
  },
  windows: {
    id: 'windows',
    cjLinkId: '17142835',
    cjName: 'Windows',
    clickUrl: 'https://www.tkqlhce.com/click-101952308-17142835',
    epc3m: '$0.63',
    epc7d: '$0.00',
    mobileOptimized: true,
    publicLabel: 'Window Replacement Pros',
    ctaLabel: 'Compare Window Quotes',
    blurb: 'Get free local quotes for whole-home window upgrades and replacement.',
    badge: 'Exterior',
  },
  tree: {
    id: 'tree',
    cjLinkId: '17407955',
    cjName: 'Tree Service',
    clickUrl: 'https://www.jdoqocy.com/click-101952308-17407955',
    epc3m: 'New',
    epc7d: 'New',
    mobileOptimized: true,
    publicLabel: 'Tree Removal & Trimming',
    ctaLabel: 'Compare Tree Service Quotes',
    blurb: 'Compare local arborists for hazardous limbs, storm removal, and stump grinding.',
    badge: 'Storm & brush',
  },
  landscaping: {
    id: 'landscaping',
    cjLinkId: '17344173',
    cjName: 'Landscaping',
    clickUrl: 'https://www.anrdoezrs.net/click-101952308-17344173',
    epc3m: 'N/A',
    epc7d: 'N/A',
    mobileOptimized: true,
    publicLabel: 'Landscaping Contractors',
    ctaLabel: 'Compare Landscaping Quotes',
    blurb: 'Clear overgrowth, regrade sod, and rebuild your yard with local pros.',
    badge: 'Yard overhaul',
  },
  gutters: {
    id: 'gutters',
    cjLinkId: '17409609',
    cjName: 'Gutters',
    clickUrl: 'https://www.dpbolvw.net/click-101952308-17409609',
    epc3m: 'New',
    epc7d: 'New',
    mobileOptimized: true,
    publicLabel: 'Gutter Install & Repair',
    ctaLabel: 'Compare Gutter Quotes',
    blurb: 'Pair a roof tear-off with new seamless gutters and downspout protection.',
    badge: 'Roofline',
  },
  asbestos_mold: {
    id: 'asbestos_mold',
    cjLinkId: '17409599',
    cjName: 'Mold & Toxic Substances',
    clickUrl: 'https://www.anrdoezrs.net/click-101952308-17409599',
    epc3m: 'New',
    epc7d: 'New',
    mobileOptimized: true,
    publicLabel: 'Asbestos, Lead & Mold Abatement',
    ctaLabel: 'Compare Abatement Quotes',
    blurb: 'Landfills ban asbestos and hazardous mold. Hire licensed testing and removal pros.',
    badge: 'Licensed abatement',
  },
  water_damage: {
    id: 'water_damage',
    cjLinkId: '17409608',
    cjName: 'Water Damage',
    clickUrl: 'https://www.dpbolvw.net/click-101952308-17409608',
    epc3m: 'New',
    epc7d: 'New',
    mobileOptimized: true,
    publicLabel: 'Water & Flood Restoration',
    ctaLabel: 'Compare Restoration Quotes',
    blurb: 'Dealing with flood tear-outs or storm water? Match with certified recovery crews.',
    badge: 'Emergency recovery',
  },
  fire_damage: {
    id: 'fire_damage',
    cjLinkId: '17409607',
    cjName: 'Fire/Smoke Damage',
    clickUrl: 'https://www.tkqlhce.com/click-101952308-17409607',
    epc3m: 'New',
    epc7d: 'New',
    mobileOptimized: true,
    publicLabel: 'Fire & Smoke Restoration',
    ctaLabel: 'Compare Fire Recovery Quotes',
    blurb: 'Connect with local disaster recovery pros for structural cleanup and restoration.',
    badge: 'Disaster recovery',
  },
  countertops: {
    id: 'countertops',
    cjLinkId: '17344210',
    cjName: 'Countertops',
    clickUrl: 'https://www.tkqlhce.com/click-101952308-17344210',
    epc3m: 'N/A',
    epc7d: 'N/A',
    mobileOptimized: true,
    publicLabel: 'Countertop Installers',
    ctaLabel: 'Compare Countertop Quotes',
    blurb: 'Compare quotes from local granite, quartz, stone, and laminate pros.',
    badge: 'Kitchen remodel',
  },
  general: {
    id: 'general',
    cjLinkId: '17141197',
    cjName: 'Homepage',
    clickUrl: 'https://www.dpbolvw.net/click-101952308-17141197',
    epc3m: '$11.37',
    epc7d: '$3.44',
    mobileOptimized: true,
    publicLabel: 'All Local Home Pros',
    ctaLabel: 'Browse Local Pros',
    blurb: 'Compare prescreened, customer-rated pros for any home repair or remodel.',
    badge: 'All trades',
  },
};

export const ANGI_CATEGORY_ORDER: readonly AngiCategoryId[] = [
  'waste',
  'siding',
  'cabinetry',
  'paving',
  'painting',
  'decks',
  'doors',
  'moving',
  'fences',
  'plumbing',
  'roofing',
  'foundations',
  'cleaning',
  'remodeling',
  'drywall',
  'concrete',
  'electrical',
  'builders',
  'tree',
  'landscaping',
  'gutters',
  'asbestos_mold',
  'water_damage',
  'fire_damage',
  'countertops',
  'handyman',
  'garage',
  'flooring',
  'windows',
  'general',
];

const ANGI_CATEGORY_ALIASES: Record<string, AngiCategoryId> = {
  'tree-service': 'tree',
};

export function isAngiCategoryId(value: string | undefined): value is AngiCategoryId {
  return Boolean(value && Object.prototype.hasOwnProperty.call(ANGI_CATEGORY_CATALOG, value));
}

export function resolveAngiCategoryId(value: string | undefined): AngiCategoryId | undefined {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) return undefined;
  if (isAngiCategoryId(normalized)) return normalized;
  return ANGI_CATEGORY_ALIASES[normalized];
}

export function getAngiCategory(id: AngiCategoryId): AngiCategoryEntry {
  return ANGI_CATEGORY_CATALOG[id];
}

export function extractCjLinkId(url: string): string | null {
  const m = /\/click-\d+-(\d+)(?:-\d+)?(?:[/?#]|$)/i.exec(url);
  return m ? m[1] : null;
}

function pickCategories(ids: readonly AngiCategoryId[]): AngiCategoryEntry[] {
  const seen = new Set<AngiCategoryId>();
  const out: AngiCategoryEntry[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(ANGI_CATEGORY_CATALOG[id]);
  }
  return out;
}

const SERVICE_PRO_MAP: Record<string, readonly AngiCategoryId[]> = {
  'roofing-dumpster-rental': ['roofing', 'siding', 'gutters'],
  'concrete-dumpster-rental': ['paving', 'foundations', 'concrete'],
  'construction-dumpster-rental': ['remodeling', 'siding', 'drywall', 'doors'],
  'demolition-dumpster-rental': ['decks', 'drywall', 'asbestos_mold', 'foundations'],
  'residential-dumpster-rental': ['remodeling', 'moving', 'cleaning', 'painting'],
  'small-dumpster-rental': ['cleaning', 'moving', 'remodeling', 'handyman'],
  'yard-waste-dumpster-rental': ['fences', 'tree', 'landscaping', 'decks'],
  'same-day-dumpster-rental': ['moving', 'water_damage', 'tree', 'fire_damage'],
  'commercial-dumpster-rental': ['remodeling', 'paving', 'roofing', 'cleaning'],
};

const SIZE_PRO_MAP: Record<string, readonly AngiCategoryId[]> = {
  '10-yard': ['paving', 'decks', 'cleaning', 'concrete'],
  '12-yard': ['fences', 'remodeling', 'cleaning', 'flooring'],
  '15-yard': ['cabinetry', 'decks', 'moving', 'remodeling'],
  '20-yard': ['roofing', 'remodeling', 'decks', 'moving'],
  '30-yard': ['siding', 'remodeling', 'drywall', 'moving'],
  '40-yard': ['remodeling', 'builders', 'foundations', 'roofing'],
  '2-yard': ['cleaning', 'remodeling', 'paving'],
  '4-yard': ['cleaning', 'remodeling', 'paving'],
  '6-yard': ['cleaning', 'paving', 'roofing'],
  '8-yard': ['cleaning', 'paving', 'roofing'],
};

const GUIDE_PRO_MAP: Record<string, readonly AngiCategoryId[]> = {
  'roof-tear-off-dumpster-size': ['roofing', 'siding', 'gutters'],
  'deck-demolition-dumpster-cost': ['decks', 'paving', 'painting', 'fences'],
  'concrete-driveway-removal-dumpster-guide': ['paving', 'concrete', 'foundations'],
  'estate-cleanout-dumpster-vs-junk-removal': ['moving', 'cleaning', 'painting', 'waste'],
  'kitchen-remodel-dumpster-size': ['cabinetry', 'painting', 'siding', 'plumbing'],
  'can-you-put-yard-waste-in-a-dumpster': ['fences', 'tree', 'landscaping'],
  'what-can-go-in-a-dumpster': ['asbestos_mold', 'painting', 'roofing'],
  'dumpster-rental-vs-junk-removal': ['moving', 'cleaning', 'remodeling'],
  'bagster-vs-dumpster-rental': ['cleaning', 'remodeling', 'handyman'],
  'dumpster-size-guide': ['roofing', 'remodeling', 'decks', 'siding'],
  'how-much-do-dumpster-rentals-cost': ['roofing', 'remodeling', 'paving', 'moving'],
  'dumpster-rental-cost-factors': ['roofing', 'paving', 'remodeling'],
  'how-long-can-you-rent-a-dumpster': ['remodeling', 'roofing', 'moving'],
  'can-you-put-a-mattress-in-a-dumpster': ['moving', 'cleaning', 'painting'],
  'can-you-put-furniture-in-a-dumpster': ['moving', 'cleaning', 'painting'],
  'can-you-put-concrete-in-a-dumpster': ['paving', 'concrete', 'foundations'],
  'can-you-put-electronics-in-a-dumpster': ['moving', 'cleaning', 'electrical'],
  'can-you-put-a-tv-in-a-dumpster': ['moving', 'cleaning', 'electrical'],
  'can-you-put-tires-in-a-dumpster': ['paving', 'cleaning', 'garage'],
  'residential-vs-commercial': ['remodeling', 'roofing', 'paving'],
  'dumpster-permits-overview': ['remodeling', 'paving', 'roofing'],
  'dumpster-trailer-vs-roll-off': ['paving', 'remodeling', 'decks'],
  'waste-management-vs-local-dumpster-rental': ['remodeling', 'roofing', 'moving'],
};

const MATERIAL_PRO_MAP: Record<string, readonly AngiCategoryId[]> = {
  roofing: ['roofing', 'siding', 'gutters'],
  concrete: ['paving', 'foundations', 'concrete'],
  yard: ['fences', 'tree', 'landscaping'],
  construction: ['remodeling', 'siding', 'drywall', 'decks'],
  household: ['moving', 'cleaning', 'painting'],
  mixed: ['remodeling', 'roofing', 'decks', 'moving'],
};

/** High-EPC general project pros for home, city, and state directory pages. */
export function getDefaultProjectCategories(limit = 4): AngiCategoryEntry[] {
  return pickCategories(['roofing', 'remodeling', 'siding', 'decks', 'paving', 'moving']).slice(
    0,
    limit,
  );
}

export function getProjectCategoriesForService(serviceSlug: string): AngiCategoryEntry[] {
  const ids = SERVICE_PRO_MAP[serviceSlug.trim().toLowerCase()];
  return ids ? pickCategories(ids) : getDefaultProjectCategories(3);
}

export function getProjectCategoriesForSize(sizeSlug: string): AngiCategoryEntry[] {
  const ids = SIZE_PRO_MAP[sizeSlug.trim().toLowerCase()];
  return ids ? pickCategories(ids) : getDefaultProjectCategories(3);
}

export function getProjectCategoriesForGuide(guideSlug: string): AngiCategoryEntry[] {
  const ids = GUIDE_PRO_MAP[guideSlug.trim().toLowerCase()];
  return ids ? pickCategories(ids) : getDefaultProjectCategories(3);
}

export function getProjectCategoriesForMaterials(
  materials: readonly string[],
  limit = 4,
): AngiCategoryEntry[] {
  const ordered: AngiCategoryId[] = [];
  for (const m of materials) {
    const mapped = MATERIAL_PRO_MAP[m.trim().toLowerCase()];
    if (mapped) ordered.push(...mapped);
  }
  if (ordered.length === 0) return getDefaultProjectCategories(limit);
  return pickCategories(ordered).slice(0, limit);
}

/** High-EPC project-type quick switcher pills rendered inside PartnerQuoteBox. */
export const PARTNER_QUOTE_PROJECT_PILLS: ReadonlyArray<{
  cat: AngiCategoryId;
  label: string;
}> = [
  { cat: 'roofing', label: 'Roofing' },
  { cat: 'decks', label: 'Decks' },
  { cat: 'siding', label: 'Siding' },
  { cat: 'cabinetry', label: 'Kitchen / Cabinets' },
  { cat: 'paving', label: 'Driveway Paving' },
  { cat: 'cleaning', label: 'Cleanout Crew' },
];
