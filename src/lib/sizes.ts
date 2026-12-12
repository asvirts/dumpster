export type DumpsterSizeSpec = {
  slug: string;
  yards: number;
  label: string;
  /** Default yardage used to filter /search (matches exact operator_sizes entries). */
  searchYards: number;
  /** Fallback nearby yardages when exact count is sparse (e.g. 12-yard -> 10 & 15 yd). */
  nearbyYards?: number[];
  seoTitle: string;
  seoDescription: string;
  tagline: string;
  /** 40–60 word answer-first summary optimized for Featured Snippets and AI Overviews. */
  directAnswer: string;
  dimensions: string;
  typicalPriceRange: string;
  weightAllowance: string;
  pickupLoads: string;
  trashBags: string;
  drivewayFit: string;
  bestFor: string[];
  watchOutFor: string[];
  sizeDownSlug?: string;
  sizeUpSlug?: string;
  faqs: Array<{ question: string; answer: string }>;
};

export const SIZE_SPECS: readonly DumpsterSizeSpec[] = [
  {
    slug: '10-yard',
    yards: 10,
    label: '10 Yard Dumpster',
    searchYards: 10,
    seoTitle: '10 Yard Dumpster Rental: Dimensions, Cost ($250–$450)',
    seoDescription:
      'Rent a 10-yard dumpster (12×8×3.5 ft, ~3 pickup loads) for $250–$450. Compare local haulers, included weight limits & driveway-safe delivery — no brokers.',
    tagline: 'Compact driveway roll-off for garage cleanouts, small remodels & heavy debris',
    directAnswer:
      'A 10-yard dumpster typically measures 12 ft long by 8 ft wide by 3.5 ft tall, holds about 3 pickup truck loads (50–60 trash bags), and costs $250–$450 for a 7-day rental with 1–3 tons included. It fits cleanly in almost any residential driveway and is the top choice for small cleanouts or heavy concrete/dirt loads.',
    dimensions: '12 ft L × 8 ft W × 3.5 ft H',
    typicalPriceRange: '$250–$450',
    weightAllowance: '1–3 tons included',
    pickupLoads: '~3 pickup truck loads',
    trashBags: '~50–60 33-gal bags',
    drivewayFit: 'Fits virtually any single-car driveway with room to spare.',
    bestFor: [
      'Single-car garage, attic, or basement cleanouts',
      'Small bathroom remodel or single-room flooring removal',
      'Small deck tear-out (up to ~250 sq ft) or shed demo',
      'Heavy inert debris: concrete, brick, asphalt, or clean dirt loads',
      'Tight urban driveways and historic neighborhoods with limited space',
    ],
    watchOutFor: [
      'Voluminous bulky furniture (couches, mattresses) fills a 10-yard box fast — step up to 12 or 15 yards if you have large items.',
      'Heavy concrete or dirt loads usually require a dedicated clean-load container; ask your local hauler before mixing materials.',
      'Confirm the exact weight cap (1 vs. 2 tons) because overage rates run $40–$100+ per extra ton.',
    ],
    sizeUpSlug: '12-yard',
    faqs: [
      {
        question: 'How much does a 10-yard dumpster rental cost?',
        answer:
          'A 10-yard dumpster typically costs $250–$450 for a 7-day rental, including delivery, pickup, and 1–3 tons of disposal. Midwest and Southern markets trend closer to $250–$375, while coastal and Northeast metros often land between $375 and $525.',
      },
      {
        question: 'What are the dimensions of a 10-yard dumpster?',
        answer:
          'Most 10-yard roll-off dumpsters measure roughly 12 feet long, 8 feet wide, and 3.5 to 4 feet tall. Exact footprints vary slightly by hauler (some lowboy heavy-debris boxes are shorter and wider), so confirm clearance for tight driveways.',
      },
      {
        question: 'Will a 10-yard dumpster fit in a residential driveway?',
        answer:
          'Yes. At roughly 12 by 8 feet, a 10-yard roll-off takes up less space than a standard midsize SUV. You still need about 50–60 feet of straight approach and 18–23 feet of vertical clearance for the delivery truck to tilt and unload safely.',
      },
      {
        question: 'Can I put concrete or roofing shingles in a 10-yard dumpster?',
        answer:
          'Yes — 10-yard dumpsters are the preferred size for dense materials like concrete, brick, dirt, and roofing shingles because larger boxes hit road weight limits before filling up. Always tell the operator up front so they quote a heavy-debris or clean-load rate.',
      },
    ],
  },
  {
    slug: '12-yard',
    yards: 12,
    label: '12 Yard Dumpster',
    searchYards: 12,
    nearbyYards: [10, 15],
    seoTitle: '12 Yard Dumpster Rental: Dimensions, Cost ($275–$475)',
    seoDescription:
      'Compare 12-yard dumpster rental sizes (12–14×8×4 ft, ~3.5–4 truck loads) & $275–$475 pricing. Driveway-friendly roll-offs direct from verified local haulers.',
    tagline: 'Driveway-friendly middle ground with 20% more volume than a 10-yard box',
    directAnswer:
      'A 12-yard dumpster typically measures 12–14 ft long by 8 ft wide by 4 ft tall, holds about 3.5–4 pickup truck loads (60–70 trash bags), and costs $275–$475 for a 7-day rental with 1.5–3 tons included. It keeps a compact residential driveway footprint while offering extra headroom for remodels and bulky junk.',
    dimensions: '12–14 ft L × 8 ft W × 4 ft H',
    typicalPriceRange: '$275–$475',
    weightAllowance: '1.5–3 tons included',
    pickupLoads: '~3.5–4 pickup truck loads',
    trashBags: '~60–70 33-gal bags',
    drivewayFit: 'Compact footprint ideal for tight suburban and urban driveways.',
    bestFor: [
      'Two-car garage cleanout or medium basement declutter',
      'Small-to-medium kitchen or bathroom remodel debris',
      'Flooring and carpet removal (up to ~1,500 sq ft)',
      'Yard cleanup, brush clearing, or small fence replacement',
      'Homeowners wanting more room than a 10-yard without a full 15-yard footprint',
    ],
    watchOutFor: [
      'Not every local hauler stocks 12-yard boxes — many carry 10- and 15-yard containers at nearly the same price, so compare both when quoting.',
      'Higher 4-foot side walls make loading heavy rubble over the top harder unless the container has a swing-open rear door.',
      'Roofing tear-offs larger than ~15–20 squares usually need a 15- or 20-yard container to avoid overfilling.',
    ],
    sizeDownSlug: '10-yard',
    sizeUpSlug: '15-yard',
    faqs: [
      {
        question: 'How much does a 12-yard dumpster rental cost?',
        answer:
          'Most 12-yard dumpster rentals run $275–$475 for a standard 7-day rental with 1.5–3 tons included. Pricing sits only $25–$50 above a 10-yard box in most markets, making it strong value when you are close to maxing out a 10-yard container.',
      },
      {
        question: 'What are the dimensions of a 12-yard dumpster?',
        answer:
          'A standard 12-yard roll-off measures 12 to 14 feet long, 7.5 to 8 feet wide, and about 3.5 to 4.5 feet high. Many residential haulers also offer rubber-wheel 12-yard dump trailers designed specifically to protect concrete and paver driveways.',
      },
      {
        question: 'How big is a 12-yard dumpster compared to a 10-yard or 15-yard?',
        answer:
          'A 12-yard container holds 20% more volume than a 10-yard dumpster (about 1 extra pickup load) with almost the exact same driveway footprint. Compared to a 15-yard box, it is roughly 2 feet shorter and slightly easier to place in tight alleys or short driveways.',
      },
      {
        question: 'What if local haulers near me do not carry 12-yard dumpsters?',
        answer:
          'Many independent haulers standardize on 10-, 15-, and 20-yard fleets. If 12-yard containers are unavailable in your ZIP code, a 15-yard roll-off typically costs only $25–$60 more and prevents paying for a costly second haul.',
      },
    ],
  },
  {
    slug: '15-yard',
    yards: 15,
    label: '15 Yard Dumpster',
    searchYards: 15,
    seoTitle: '15 Yard Dumpster Rental: Dimensions, Cost ($325–$525)',
    seoDescription:
      'Rent a 15-yard roll-off dumpster (16×8×4 ft, ~4.5 pickup loads) for $325–$525. Compare local haulers, tonnage limits & driveway-safe drops with $0 broker fees.',
    tagline: 'Versatile residential roll-off for kitchen remodels, flooring & deck demo',
    directAnswer:
      'A 15-yard dumpster typically measures 16 ft long by 7.5–8 ft wide by 4–4.5 ft tall, holds roughly 4.5 pickup truck loads (80–90 trash bags), and costs $325–$525 for a 7-day rental with 2–3 tons included. It is the ideal fit for single-room renovations, mid-size cleanouts, and smaller roof tear-offs.',
    dimensions: '16 ft L × 7.5–8 ft W × 4–4.5 ft H',
    typicalPriceRange: '$325–$525',
    weightAllowance: '2–3 tons included',
    pickupLoads: '~4.5 pickup truck loads',
    trashBags: '~80–90 33-gal bags',
    drivewayFit: 'Fits standard residential driveways while leaving room to walk around.',
    bestFor: [
      'Full kitchen remodel (cabinets, countertops, drywall, flooring)',
      'Multi-room flooring or carpet removal (up to ~2,000 sq ft)',
      'Single-layer roof tear-off on a small-to-midsize home (up to ~20 squares)',
      'Medium deck removal (up to ~400 sq ft) or detached garage cleanout',
      'Moving cleanouts for a 2–3 bedroom home or townhouse',
    ],
    watchOutFor: [
      'A 20-yard dumpster often costs only $30–$75 more than a 15-yard box — if your remodel could grow, stepping up avoids paying for a second haul.',
      'Do not load above the top rim (water-level line); haulers cannot legally tarp or transport overfilled containers.',
      'Ask for wooden boards under the steel rails on asphalt or stamped concrete driveways.',
    ],
    sizeDownSlug: '12-yard',
    sizeUpSlug: '20-yard',
    faqs: [
      {
        question: 'How much does a 15-yard dumpster cost to rent?',
        answer:
          'A 15-yard dumpster typically costs $325–$525 for a 7-day rental including delivery, pickup, and 2–3 tons of weight allowance. High-tipping-fee coastal cities can reach $550–$675, while Midwest and Southern markets frequently start near $300–$375.',
      },
      {
        question: 'What are the dimensions of a 15-yard dumpster?',
        answer:
          'Most 15-yard roll-off containers measure about 16 feet long, 7.5 to 8 feet wide, and 4 to 4.5 feet high. That low wall height makes walking in heavy cabinets or tossing debris over the side straightforward for DIY projects.',
      },
      {
        question: 'Is a 15-yard or 20-yard dumpster better for a kitchen remodel?',
        answer:
          'A 15-yard dumpster handles most standard kitchen gut-outs (cabinets, drywall, appliances, flooring). Choose a 20-yard box if you are also removing adjacent wall framing, tile subflooring, or doing a second room at the same time.',
      },
      {
        question: 'How much weight can a 15-yard dumpster hold?',
        answer:
          'Most 15-yard rentals include 2 to 3 tons (4,000–6,000 lbs) in the base rate, with maximum legal haul limits around 4–5 tons depending on the truck. Extra tonnage above your included allowance typically costs $45–$100 per ton.',
      },
    ],
  },
  {
    slug: '20-yard',
    yards: 20,
    label: '20 Yard Dumpster',
    searchYards: 20,
    seoTitle: '20 Yard Dumpster Rental: Dimensions, Cost ($350–$575)',
    seoDescription:
      'Rent a 20-yard dumpster (22×8×4.5 ft, ~6 pickup loads) for $350–$575. Most popular size for roof tear-offs & whole-home cleanouts. Compare local haulers direct.',
    tagline: 'Most popular residential roll-off — low walls, full driveway fit, best value per yard',
    directAnswer:
      'A 20-yard dumpster typically measures 22 ft long by 8 ft wide by 4.5 ft tall, holds about 6 pickup truck loads (110–130 trash bags), and costs $350–$575 for a 7-day rental with 2–4 tons included. It is the most popular residential size for roof replacements, whole-home cleanouts, and multi-room remodels.',
    dimensions: '22 ft L × 8 ft W × 4.5 ft H',
    typicalPriceRange: '$350–$575',
    weightAllowance: '2–4 tons included',
    pickupLoads: '~6 pickup truck loads',
    trashBags: '~110–130 33-gal bags',
    drivewayFit: 'Fits most standard suburban driveways (requires ~22 ft length + truck approach).',
    bestFor: [
      'Roof tear-offs up to 2,500–3,000 sq ft (single-layer architectural shingles)',
      'Whole-home, basement, and estate cleanouts',
      'Large kitchen + bath remodels or multi-room renovations',
      'Large deck removal (400+ sq ft), siding, or window replacements',
      'Major landscaping, storm cleanup, and bulky household furniture',
    ],
    watchOutFor: [
      'At 22 feet long, confirm your driveway has clear depth without blocking the public sidewalk — overhanging a sidewalk can trigger municipal right-of-way tickets.',
      'Two-layer architectural shingle roofs can exceed 3–4 tons; verify your included tonnage and per-ton overage rate before loading.',
      'Load heavy items evenly front-to-back and walk bulky furniture in through the rear swing door to maximize space.',
    ],
    sizeDownSlug: '15-yard',
    sizeUpSlug: '30-yard',
    faqs: [
      {
        question: 'How much does a 20-yard dumpster rental cost?',
        answer:
          'A 20-yard dumpster typically costs $350–$575 nationwide for a 7-day rental with 2–4 tons included. Prices start near $325–$450 in lower-cost Midwest and Texas markets and reach $600–$850 in New York, Boston, and coastal California.',
      },
      {
        question: 'What are the dimensions of a 20-yard dumpster?',
        answer:
          'Standard 20-yard roll-off dumpsters measure roughly 22 feet long, 7.5 to 8 feet wide, and 4 to 4.5 feet high. Because the side walls stay around chest height, it is much easier to load by hand than taller 30- and 40-yard containers.',
      },
      {
        question: 'How many pickup truck loads fit in a 20-yard dumpster?',
        answer:
          'A 20-yard dumpster holds about 6 standard full-size pickup truck loads (or roughly 110–130 33-gallon contractor trash bags). It offers the lowest cost per cubic yard of any residential roll-off size.',
      },
      {
        question: 'Will a 20-yard dumpster handle a full roof replacement?',
        answer:
          'Yes, for most single-layer residential roofs up to 2,500–3,000 square feet (25–30 roofing squares). If your home has two layers of shingles, wood shake, or a steeper/larger roofline, ask your hauler about weight caps or stepping up to a 30-yard box.',
      },
    ],
  },
  {
    slug: '30-yard',
    yards: 30,
    label: '30 Yard Dumpster',
    searchYards: 30,
    seoTitle: '30 Yard Dumpster Rental: Dimensions, Cost ($450–$725)',
    seoDescription:
      'Rent a 30-yard dumpster (22×8×6 ft, ~9 pickup loads) for $450–$725. Ideal for major renovations, estate cleanouts & construction. Compare local haulers.',
    tagline: 'High-wall roll-off for whole-house remodels, estate cleanouts & contractor jobs',
    directAnswer:
      'A 30-yard dumpster typically measures 22 ft long by 8 ft wide by 6 ft tall, holds about 9 pickup truck loads (170–190 trash bags), and costs $450–$725 for a 7-day rental with 3–5 tons included. Its 6-foot side walls give 50% more capacity than a 20-yard box on the same footprint.',
    dimensions: '22 ft L × 8 ft W × 6 ft H',
    typicalPriceRange: '$450–$725',
    weightAllowance: '3–5 tons included',
    pickupLoads: '~9 pickup truck loads',
    trashBags: '~170–190 33-gal bags',
    drivewayFit: 'Same 22×8 ft footprint as a 20-yard box, but heavier — check surface strength and overhead clearance.',
    bestFor: [
      'Whole-house renovations, major additions, and gut remodels',
      'Full estate cleanouts, hoarding cleanups, and multi-floor moves',
      'Full exterior siding and window replacement on large homes',
      'Small building demolition, garage tear-down, or commercial build-out',
      'Bulky, lighter construction framing and packaging waste',
    ],
    watchOutFor: [
      'Do NOT fill a 30-yard dumpster with concrete, dirt, brick, or dense plaster — it will exceed legal road weight limits long before it is half full.',
      'The 6-foot walls require walking heavier loads through the rear swinging door; leave 8+ feet of clear space behind the container.',
      'Check city street-permit rules if your driveway cannot support a heavier roll-off load.',
    ],
    sizeDownSlug: '20-yard',
    sizeUpSlug: '40-yard',
    faqs: [
      {
        question: 'How much does a 30-yard dumpster rental cost?',
        answer:
          'A 30-yard dumpster generally costs $450–$725 for a 7-day rental with 3–5 tons included. Major Northeast and West Coast metros often price between $650 and $950 depending on local landfill tipping fees.',
      },
      {
        question: 'What are the dimensions of a 30-yard dumpster?',
        answer:
          'Most 30-yard roll-offs measure 22 feet long, 7.5 to 8 feet wide, and 5.5 to 6 feet high. It occupies the same driveway footprint as a 20-yard container but adds 1.5–2 feet of wall height for 50% extra volume.',
      },
      {
        question: 'What is the weight limit on a 30-yard dumpster?',
        answer:
          'Standard 30-yard quotes include 3 to 5 tons (6,000–10,000 lbs) in the base price, with maximum safe haul limits typically capped at 6–8 tons. Exceeding the included tonnage incurs $45–$100+ per extra ton.',
      },
      {
        question: 'When should I choose a 30-yard instead of a 20-yard dumpster?',
        answer:
          'Choose a 30-yard box for multi-room gut remodels, full estate cleanouts, garage demolitions, or bulky construction debris where volume — not heavy concrete or dirt — is the main constraint. One 30-yard container is much cheaper than hauling two 20-yard boxes.',
      },
    ],
  },
  {
    slug: '40-yard',
    yards: 40,
    label: '40 Yard Dumpster',
    searchYards: 40,
    seoTitle: '40 Yard Dumpster Rental: Dimensions, Cost ($550–$875)',
    seoDescription:
      'Rent a 40-yard dumpster (22×8×8 ft, ~12 pickup loads) for $550–$875. Built for commercial construction, demolition & large cleanouts. Compare local haulers.',
    tagline: 'Maximum-capacity roll-off for commercial construction, demolition & high-volume jobs',
    directAnswer:
      'A 40-yard dumpster typically measures 22 ft long by 8 ft wide by 8 ft tall, holds roughly 12 pickup truck loads (230–250 trash bags), and costs $550–$875+ for a 7–14 day rental with 4–6+ tons included. It is the largest standard roll-off container, built for commercial job sites and major demolitions.',
    dimensions: '22 ft L × 8 ft W × 8 ft H',
    typicalPriceRange: '$550–$875+',
    weightAllowance: '4–6+ tons included',
    pickupLoads: '~12 pickup truck loads',
    trashBags: '~230–250 33-gal bags',
    drivewayFit: 'Best for commercial sites, wide lots, or long flat driveways — 8 ft walls and heavy lift weight require wide truck clearance.',
    bestFor: [
      'Commercial construction, retail/office build-outs, and new home builds',
      'Major structural demolition and commercial roof tear-offs',
      'Large multi-unit property or warehouse cleanouts',
      'High-volume lightweight debris (wood framing, drywall, packaging, furniture)',
      'Contractors needing continuous haul-and-swap service on active sites',
    ],
    watchOutFor: [
      'Never use a 40-yard container for dense concrete, dirt, asphalt, or heavy roofing tear-offs — DOT axle limits cap total load weight well below container volume.',
      'Requires ~60 feet of straight approach and 23+ feet of overhead clearance with no low trees or power lines.',
      'Confirm multi-haul swap rates and account billing terms with local haulers for multi-week commercial projects.',
    ],
    sizeDownSlug: '30-yard',
    faqs: [
      {
        question: 'How much does a 40-yard dumpster rental cost?',
        answer:
          'A 40-yard dumpster typically costs $550–$875+ for a standard 7-to-14-day rental with 4–6 tons included. Dense coastal metros and heavy C&D loads can exceed $950–$1,200 depending on local transfer-station tipping rates.',
      },
      {
        question: 'What are the dimensions of a 40-yard dumpster?',
        answer:
          'Standard 40-yard roll-off containers measure 22 feet long, 7.5 to 8 feet wide, and 7.5 to 8 feet tall. Because the walls are 8 feet high, crews typically load through the rear swinging door or use machinery/chutes.',
      },
      {
        question: 'How much weight can a 40-yard dumpster legally haul?',
        answer:
          'Most quotes include 4 to 6 tons (8,000–12,000 lbs) in the base rate, and highway axle laws usually cap maximum haulable weight around 8–10 tons. For heavy concrete or dirt demolition, split loads into smaller 10- or 20-yard heavy-debris boxes.',
      },
      {
        question: 'Can a 40-yard dumpster be placed in a residential driveway?',
        answer:
          'Only if you have a long, flat, reinforced driveway with wide street access and at least 23 feet of vertical clearance. The combined weight of the roll-off truck and a loaded 40-yard box can crack older residential concrete, so confirm surface protection with your hauler.',
      },
    ],
  },
];

export function getAllSizeSpecs(): readonly DumpsterSizeSpec[] {
  return SIZE_SPECS;
}

export function getSizeSpecBySlug(slug: string): DumpsterSizeSpec | null {
  const normalized = slug.trim().toLowerCase();
  return SIZE_SPECS.find((s) => s.slug === normalized) ?? null;
}

export function sizeSlugForYards(yards: number): string | null {
  return SIZE_SPECS.find((s) => s.yards === yards)?.slug ?? null;
}
