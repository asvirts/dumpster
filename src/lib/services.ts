import type { MaterialId } from './constants';

export type ServiceFilterCriteria = {
  material?: MaterialId;
  sameDayOnly?: boolean;
  drivewayOnly?: boolean;
  minYards?: number;
};

export type DumpsterServiceSpec = {
  slug: string;
  name: string;
  shortLabel: string;
  eyebrow: string;
  seoTitle: string;
  seoDescription: string;
  tagline: string;
  directAnswer: string;
  typicalPriceRange: string;
  weightGuidance: string;
  leadTime: string;
  recommendedSizeSlugs: string[];
  bestFor: string[];
  watchOutFor: string[];
  filterCriteria: ServiceFilterCriteria;
  searchParams: {
    material?: MaterialId;
    sameDay?: '1';
    driveway?: '1';
    size?: string;
  };
  relatedGuideSlugs: Array<{ slug: string; label: string }>;
  faqs: Array<{ question: string; answer: string }>;
};

export const SERVICE_SPECS: readonly DumpsterServiceSpec[] = [
  {
    slug: 'construction-dumpster-rental',
    name: 'Construction Dumpster Rental',
    shortLabel: 'Construction',
    eyebrow: 'Job-site C&D roll-offs',
    seoTitle: 'Construction Dumpster Rental: 20–40 Yd Rates & Specs',
    seoDescription:
      'Rent a 20-, 30-, or 40-yard construction dumpster ($350–$875+) direct from local haulers. Compare C&D weight caps, haul-and-swap rates & quotes.',
    tagline: 'Heavy-duty 20–40 yard roll-off containers for remodels, new builds & job sites',
    directAnswer:
      'A construction dumpster rental typically uses a 20-, 30-, or 40-yard open-top roll-off container and costs $350–$875+ for a 7-to-14-day rental with 2–6 tons included. Contractors and builders rely on local operators for fast haul-and-swap scheduling, C&D debris acceptance, and predictable per-ton overage pricing.',
    typicalPriceRange: '$350–$875+',
    weightGuidance: '2–6+ tons included (up to 8–10 tons legal max)',
    leadTime: 'Next-day standard · same-day swaps in major metros',
    recommendedSizeSlugs: ['20-yard', '30-yard', '40-yard'],
    bestFor: [
      'New home builds, structural additions, and commercial tenant build-outs',
      'Whole-house gut renovations, drywall, framing lumber, and subfloor tear-outs',
      'Window, door, siding, and cabinetry replacement debris',
      'Active contractor job sites needing scheduled haul-and-swap service',
    ],
    watchOutFor: [
      'Keep dense concrete, brick, and excavation dirt out of 30- and 40-yard C&D containers. Heavy inert material hits DOT axle limits before the box is half full.',
      'Cities like Seattle, Portland, and San Francisco enforce mandatory C&D recycling diversion rules; confirm clean wood or metal sorting requirements upfront.',
      'Confirm multi-haul swap rates, daily extension terms, and weekend delivery cutoff times before framing starts.',
    ],
    filterCriteria: { material: 'construction' },
    searchParams: { material: 'construction' },
    relatedGuideSlugs: [
      { slug: 'residential-vs-commercial', label: 'Residential vs. commercial rentals' },
      { slug: 'how-much-do-dumpster-rentals-cost', label: '2027 dumpster rental prices' },
      { slug: 'dumpster-rental-cost-factors', label: 'Cost factors & weight overages' },
      { slug: 'waste-management-vs-local-dumpster-rental', label: 'National haulers vs. local operators' },
    ],
    faqs: [
      {
        question: 'What size dumpster is most common for construction sites?',
        answer:
          'Contractors most commonly rent 30-yard roll-offs for major remodels and new home builds, and 40-yard containers for large commercial construction and framing waste. For smaller single-room remodels or heavy shingle/masonry tear-outs, a 20-yard container offers lower walls and easier loading.',
      },
      {
        question: 'How much does a construction dumpster rental cost?',
        answer:
          'Most 20- to 40-yard construction roll-off rentals cost $350–$875+ per haul including 2–6 tons of disposal and 7–14 days on site. High-tipping-fee coastal cities can exceed $950, while recurring contractor accounts often get discounted haul-and-swap rates.',
      },
      {
        question: 'What construction debris is allowed in a roll-off dumpster?',
        answer:
          'Standard C&D roll-offs accept lumber, drywall, plywood, siding, flooring, insulation, cabinetry, plumbing pipe, and non-hazardous packaging. Asbestos, wet paint, adhesives, fuel cans, and pressurized cylinders are strictly prohibited.',
      },
      {
        question: 'Can I schedule recurring swaps on a long-term construction project?',
        answer:
          'Yes. Most independent local operators offer live-swap or next-day haul-and-return service so crews never lose work hours waiting on an empty container. Confirm swap pricing and lead time before opening the job site.',
      },
    ],
  },
  {
    slug: 'residential-dumpster-rental',
    name: 'Residential Dumpster Rental',
    shortLabel: 'Residential',
    eyebrow: 'Driveway-safe home roll-offs',
    seoTitle: 'Residential Dumpster Rental: Driveway Sizes & Prices',
    seoDescription:
      'Compare driveway-safe 10–20 yd residential dumpster rentals ($250–$575) from local operators. Low walls, board protection & transparent flat rates.',
    tagline: 'Compact, driveway-friendly 10–20 yard containers for home cleanouts & remodels',
    directAnswer:
      'A residential dumpster rental typically uses a compact 10-, 12-, 15-, or 20-yard roll-off or rubber-wheel trailer and costs $250–$575 for a 7-day flat-rate rental. Designed to fit standard home driveways without city street permits, residential boxes have low side walls and swinging rear doors for easy hand loading.',
    typicalPriceRange: '$250–$575',
    weightGuidance: '1–4 tons included',
    leadTime: '1–2 days typical · same-day available in many cities',
    recommendedSizeSlugs: ['10-yard', '12-yard', '15-yard', '20-yard'],
    bestFor: [
      'Garage, attic, basement, and whole-home moving cleanouts',
      'DIY kitchen, bathroom, flooring, and deck remodeling projects',
      'Estate cleanouts, downsizing, and bulky household furniture disposal',
      'Homeowners wanting private driveway drop-off with $0 street permit fees',
    ],
    watchOutFor: [
      'Ask your operator to place 2×6 wooden boards or plywood under steel rails, or choose a rubber-wheel dumpster trailer for paver and stamped concrete driveways.',
      'Confirm HOA duration rules before delivery; many subdivisions limit driveway containers to 7–14 days.',
      'Check overhead tree branches and utility wires (18–23 ft vertical clearance needed for roll-off delivery trucks).',
    ],
    filterCriteria: { drivewayOnly: true },
    searchParams: { driveway: '1' },
    relatedGuideSlugs: [
      { slug: 'dumpster-trailer-vs-roll-off', label: 'Dumpster trailer vs. roll-off' },
      { slug: 'dumpster-rental-vs-junk-removal', label: 'Dumpster vs. junk removal' },
      { slug: 'bagster-vs-dumpster-rental', label: 'Bagster vs. 10-yard dumpster' },
      { slug: 'dumpster-permits-overview', label: 'Driveway vs. street permit rules' },
    ],
    faqs: [
      {
        question: 'What size dumpster is best for residential home projects?',
        answer:
          'A 10- or 12-yard container fits single-car garage cleanouts and small bathroom remodels. A 15-yard box handles kitchen remodels and flooring tear-outs, while a 20-yard roll-off is the #1 residential size for whole-home cleanouts and roof replacements.',
      },
      {
        question: 'Will a residential dumpster damage my driveway?',
        answer:
          'Not when placed properly. Request wooden planks under the container rails or book a rubber-wheel dumpster trailer if you have pavers, stamped concrete, or fresh asphalt, and avoid overloading heavy concrete on thin residential slabs.',
      },
      {
        question: 'Do I need a permit to put a dumpster in my driveway?',
        answer:
          'In almost all US cities, placing a dumpster entirely on your private driveway requires no municipal street permit (just make sure it does not block the public sidewalk). Check HOA guidelines if you live in a managed neighborhood.',
      },
      {
        question: 'How long can I keep a residential dumpster rental?',
        answer:
          'Standard residential quotes include 7 to 14 days on site. If your cleanout or remodel runs long, most local operators charge $5–$25 per extra day when arranged in advance.',
      },
    ],
  },
  {
    slug: 'small-dumpster-rental',
    name: 'Small & Mini Dumpster Rental',
    shortLabel: 'Small & Mini',
    eyebrow: 'Compact 2–10 yd home & tight-space bins',
    seoTitle: 'Small & Mini Dumpster Rental: 2–10 Yd Sizes & Prices',
    seoDescription:
      'Compare small and mini dumpster rentals (2, 4, 6, 8 & 10-yard) for tight driveways & home cleanouts ($225–$450). Check roll-off vs. front-load specs.',
    tagline: 'Tight-driveway 2, 4, 6, 8 & 10-yard mini roll-offs, trailers & compact bins',
    directAnswer:
      'A small or mini dumpster rental typically uses a compact 6-, 8-, or 10-yard temporary roll-off or rubber-wheel trailer ($225–$450 for 7 days) built for tight driveways, alleys, and homeowner cleanouts, whereas 2-, 4-, 6-, and 8-yard front-load bins ($80–$350/month) serve recurring commercial business trash.',
    typicalPriceRange: '$225–$450 (7-day mini roll-off) · $80–$350/mo (2–8 yd commercial)',
    weightGuidance: '400–1,600 lbs (2–8 yd front-load) · 1–3 tons (6–10 yd roll-off)',
    leadTime: '1–2 days typical · same-day in many metros',
    recommendedSizeSlugs: ['2-yard', '4-yard', '6-yard', '8-yard', '10-yard'],
    bestFor: [
      'Homeowners with short, narrow, or sloped city driveways and alley access',
      'Single-car garage, attic, basement, or shed cleanouts (~1–3 pickup truck loads)',
      'Small bathroom remodels, single-room flooring tear-outs, and yard brush loads',
      'Heavy concrete, brick, or dirt loads using a compact 10-yard lowboy roll-off',
      'Small shops, cafes, and offices needing recurring 2-, 4-, 6-, or 8-yard front-load bins',
    ],
    watchOutFor: [
      'Most waste haulers only offer 2- and 4-yard bins on monthly commercial contracts, not 7-day home drops. For one-time residential cleanouts, 10-yard mini roll-offs are the most widely stocked size.',
      'In most US metros, a 10-yard roll-off costs nearly the same as a specialty 6- or 8-yard mini bin because delivery and truck fuel make up most of the flat rate.',
      'If your pile is under 3 cubic yards (~1 pickup load), compare a 3-yard Bagster bag or single-load junk removal before booking a roll-off container.',
    ],
    filterCriteria: { drivewayOnly: true },
    searchParams: { driveway: '1', size: '10' },
    relatedGuideSlugs: [
      { slug: 'bagster-vs-dumpster-rental', label: 'Bagster vs. 10-yard dumpster' },
      { slug: 'dumpster-trailer-vs-roll-off', label: 'Rubber-wheel trailer vs. roll-off' },
      { slug: 'dumpster-rental-vs-junk-removal', label: 'Small dumpster vs. junk removal' },
      { slug: 'will-a-dumpster-damage-my-driveway', label: 'Protecting tight residential driveways' },
      { slug: 'how-long-can-you-rent-a-dumpster', label: 'How long you can keep a rental' },
    ],
    faqs: [
      {
        question: 'What is the smallest dumpster a homeowner can rent for a one-time cleanout?',
        answer:
          'A 10-yard roll-off (roughly 12 ft long × 8 ft wide × 3.5 ft tall, smaller than a midsize SUV) is the smallest temporary dumpster stocked by most local operators nationwide. Select regional haulers also rent 6- or 8-yard mini roll-offs and rubber-wheel dump trailers for narrow urban alleys.',
      },
      {
        question: 'Can homeowners rent a 2-yard or 4-yard dumpster for a week?',
        answer:
          'Usually no. 2-, 4-, 6-, and 8-yard front-load containers with hinged lids are serviced by commercial front-load trucks on ongoing monthly business contracts ($80–$350/month). For a one-week residential cleanout, choose a 10-yard roll-off, a 3-yard Bagster bag, or single-load junk removal.',
      },
      {
        question: 'How much does a small or mini dumpster rental cost?',
        answer:
          'A temporary 6- to 10-yard mini roll-off or rubber-wheel dumpster trailer typically costs $225–$450 for a 7-day rental with 1–3 tons included. Because haulers pay nearly the same driver and fuel overhead regardless of box length, a 10-yard box is often only $15–$40 more than an 8-yard mini bin.',
      },
      {
        question: 'Will a small dumpster fit in a tight or short residential driveway?',
        answer:
          'Yes. A compact 10-yard roll-off or 6–10 yard rubber-wheel trailer fits easily in a single parking space (roughly 10–12 ft long × 7–8 ft wide). Confirm at least 10 ft of horizontal width, 50 ft of straight approach, and 18–23 ft of overhead clearance from trees and utility lines—or book a rubber-wheel trailer pulled by a pickup truck for ultra-tight access.',
      },
    ],
  },
  {
    slug: 'commercial-dumpster-rental',
    name: 'Commercial & Business Dumpster Rental',
    shortLabel: 'Commercial',
    eyebrow: 'Business waste & roll-off accounts',
    seoTitle: 'Commercial Dumpster Rental: 2–40 Yd Business Pricing',
    seoDescription:
      'Compare commercial dumpster rentals for businesses: 2–8 yd front-load monthly service ($80–$350/mo) and 20–40 yd commercial roll-offs for build-outs & sites.',
    tagline: 'Recurring 2–8 yd front-load service and temporary 20–40 yd commercial roll-offs',
    directAnswer:
      'Commercial dumpster rentals fall into two categories: permanent 2- to 8-yard front-load bins for ongoing weekly business trash ($80–$350/month) and temporary 20- to 40-yard roll-off containers ($375–$900+ per haul) for commercial renovations, warehouse cleanouts, retail build-outs, and active construction sites.',
    typicalPriceRange: '$80–$350/mo (2–8 yd) · $375–$900+ (roll-off)',
    weightGuidance: '400–1,600 lbs (front-load) · 3–6+ tons (roll-off)',
    leadTime: '1–3 business days · priority dispatch for accounts',
    recommendedSizeSlugs: ['2-yard', '4-yard', '6-yard', '8-yard', '30-yard', '40-yard'],
    bestFor: [
      'Restaurants, retail stores, offices, and multi-family apartment complexes (2–8 yd front-load)',
      'Commercial tenant build-outs, warehouse cleanouts, and office relocations (20–40 yd roll-off)',
      'Property managers coordinating multi-unit turnovers and capital improvements',
      'Businesses comparing independent local haulers against national waste contracts',
    ],
    watchOutFor: [
      'Review multi-year commercial front-load contracts carefully for automatic renewal windows, annual rate escalators, and fuel/environmental fees.',
      'Never dump dense construction debris, pallets, or appliances into a 2–8 yd front-load bin. Rent a temporary roll-off to avoid container damage and rejected lifts.',
      'Confirm concrete pad thickness, enclosure gate clearance, and lock-bar needs before delivery.',
    ],
    filterCriteria: { minYards: 20 },
    searchParams: { size: '30' },
    relatedGuideSlugs: [
      { slug: 'residential-vs-commercial', label: 'Residential vs. commercial compared' },
      { slug: 'waste-management-vs-local-dumpster-rental', label: 'WM & Republic vs. local operators' },
      { slug: 'dumpster-size-guide', label: 'Complete dumpster size guide' },
      { slug: 'how-much-do-dumpster-rentals-cost', label: '2027 dumpster pricing guide' },
    ],
    faqs: [
      {
        question: 'How much does a commercial dumpster cost per month?',
        answer:
          'Ongoing weekly commercial front-load service typically costs $80–$175/month for a 2-yard bin, $110–$225/month for a 4-yard, $140–$275/month for a 6-yard, and $175–$350/month for an 8-yard container, depending on metro tipping fees and pickup frequency.',
      },
      {
        question: 'What size commercial dumpster does a small business or restaurant need?',
        answer:
          'Small offices and retail boutiques typically use a 2- or 4-yard front-load container emptied once weekly. Busy restaurants, 25–50 unit apartment buildings, and strip centers usually require a 6- or 8-yard dumpster (often with 2–3× weekly pickups).',
      },
      {
        question: 'Can a business rent a temporary roll-off without signing a monthly contract?',
        answer:
          'Yes. For office cleanouts, retail build-outs, warehouse purges, or roof replacements, you can book a one-time 20-, 30-, or 40-yard roll-off dumpster on a flat 7-to-14-day rate with no long-term waste contract.',
      },
      {
        question: 'Are local commercial haulers cheaper than national waste companies?',
        answer:
          'Often yes. Independent local operators frequently offer simpler flat-rate pricing, shorter contracts, and fewer layered environmental or administrative surcharges than national corporate haulers.',
      },
    ],
  },
  {
    slug: 'same-day-dumpster-rental',
    name: 'Same-Day Dumpster Rental',
    shortLabel: 'Same-Day Delivery',
    eyebrow: 'Urgent & emergency roll-off dispatch',
    seoTitle: 'Same-Day Dumpster Rental: Fast Local Delivery & Quotes',
    seoDescription:
      'Need a dumpster today? Compare local operators offering same-day and next-day roll-off delivery across US metros. Call for fast dispatch.',
    tagline: 'Urgent same-day and next-day roll-off drop-off direct from local dispatch yards',
    directAnswer:
      'Same-day dumpster rental is available in most major US metros when you call an independent local operator early in the morning (typically before 10:00–11:00 AM local time). Pricing usually matches standard flat rates ($275–$650) or adds a modest $25–$75 rush fee, with 10-, 15-, and 20-yard containers having the highest same-day availability.',
    typicalPriceRange: '$275–$650 (occasional $25–$75 rush fee)',
    weightGuidance: '1–4 tons included depending on box size',
    leadTime: 'Same day (order before ~10 AM) or guaranteed next morning',
    recommendedSizeSlugs: ['10-yard', '15-yard', '20-yard', '30-yard'],
    bestFor: [
      'Last-minute moving cleanouts, real-estate closings, and inspection deadlines',
      'Emergency storm cleanup, flood tear-outs, and fallen tree debris',
      'Contractors whose primary container filled faster than scheduled',
      'Weekend DIY cleanouts when you need a driveway drop before noon',
    ],
    watchOutFor: [
      'Avoid national brokers for same-day jobs. Brokers add relay delays while calling subcontractors; speak directly with local dispatch or use instant phone quotes.',
      'Same-day drops are almost always limited to private driveways because municipal street permits take 2–5 business days to approve.',
      'Clear cars, basketball hoops, and locked gates immediately so the driver can drop on the first open route slot.',
    ],
    filterCriteria: { sameDayOnly: true },
    searchParams: { sameDay: '1' },
    relatedGuideSlugs: [
      { slug: 'waste-management-vs-local-dumpster-rental', label: 'Why local operators deliver faster' },
      { slug: 'how-much-do-dumpster-rentals-cost', label: '2027 dumpster rental prices' },
      { slug: 'dumpster-rental-vs-junk-removal', label: 'Same-day junk removal alternative' },
      { slug: 'dumpster-permits-overview', label: 'Driveway vs. street permit lead times' },
    ],
    faqs: [
      {
        question: 'Can I really get a dumpster delivered the same day?',
        answer:
          'Yes, in most mid-size and major US metros, especially if you call local operators before 10:00 AM on a weekday and have a clear private driveway. During peak spring and October storm/remodel surges, calling early gives you the best shot at an afternoon slot.',
      },
      {
        question: 'Does same-day dumpster rental cost extra?',
        answer:
          'Many local operators provide same-day delivery at no extra fee if a truck is already running your side of town. When rush dispatch requires rerouting a driver, expect an expedited fee of roughly $25–$75.',
      },
      {
        question: 'Which dumpster sizes are easiest to get same day?',
        answer:
          '20-yard and 15-yard containers are the largest part of most local fleets and have the best same-day availability, followed by 10-yard boxes. Specialty 12-yard, 40-yard, or dedicated concrete lowboy boxes more often book 1–2 days out.',
      },
      {
        question: 'What if no local roll-off operator has same-day availability?',
        answer:
          'If you need debris gone within hours and roll-off routes are full, check next-morning early drop windows (often 7–9 AM) or compare same-day full-service junk removal for smaller cleanouts under 10–12 cubic yards.',
      },
    ],
  },
  {
    slug: 'concrete-dumpster-rental',
    name: 'Concrete, Brick & Dirt Dumpster Rental',
    shortLabel: 'Concrete & Dirt',
    eyebrow: 'Heavy-debris clean-load roll-offs',
    seoTitle: 'Concrete & Dirt Dumpster Rental: 10 Yd Heavy-Debris',
    seoDescription:
      'Rent a dedicated 10-yard concrete, brick, asphalt, or clean dirt dumpster ($300–$600). Avoid highway weight overages with clean-load heavy-debris pricing.',
    tagline: 'Lowboy 10-yard heavy-debris roll-offs built for concrete, brick, asphalt & dirt',
    directAnswer:
      'A concrete or dirt dumpster rental almost always uses a dedicated 10-yard heavy-debris ("lowboy") roll-off and costs $300–$600 flat rate. Because concrete weighs roughly 2 tons per cubic yard, larger 20–40 yard dumpsters hit DOT road axle limits long before filling up, while clean, unmixed concrete can be recycled at lower rates.',
    typicalPriceRange: '$300–$600 (dedicated clean-load flat rate)',
    weightGuidance: 'Up to 8–10 tons on heavy-duty clean-load 10-yd boxes',
    leadTime: '1–2 days typical',
    recommendedSizeSlugs: ['10-yard', '12-yard', '20-yard'],
    bestFor: [
      'Driveway, sidewalk, patio, and garage slab concrete tear-outs',
      'Brick wall, chimney, stone retaining wall, and block demolition',
      'Asphalt paving removal and clean excavation fill dirt / soil grading',
      'Contractors wanting clean-load recycling discounts instead of mixed-landfill tonnage',
    ],
    watchOutFor: [
      'Never mix wood, drywall, plastic, trash, or heavy rebar into a clean-concrete load. Contamination voids the clean-load rate and triggers full landfill per-ton billing.',
      'Do NOT fill a 20-, 30-, or 40-yard container full of concrete or dirt; drivers legally cannot haul overweight containers and will require you to offload debris by hand.',
      'Ask your operator about allowable slab thickness, wire mesh/rebar limits, and exact fill lines (many 20-yard boxes may only be filled 1/4 to 1/2 full with heavy inert rubble).',
    ],
    filterCriteria: { material: 'concrete' },
    searchParams: { material: 'concrete' },
    relatedGuideSlugs: [
      { slug: 'what-can-go-in-a-dumpster', label: 'Allowed heavy & inert materials' },
      { slug: 'dumpster-size-guide', label: 'Dumpster sizes & weight limits' },
      { slug: 'dumpster-rental-cost-factors', label: 'How weight overages work' },
      { slug: 'can-you-put-yard-waste-in-a-dumpster', label: 'Sod, dirt & yard debris rules' },
    ],
    faqs: [
      {
        question: 'What size dumpster do I need for concrete or dirt?',
        answer:
          'A 10-yard heavy-debris roll-off is the industry standard for concrete, brick, asphalt, and dirt. A full 10-yard load of broken concrete can already weigh 8–10 tons (the legal highway limit for most roll-off trucks), making larger boxes unusable for full heavy loads.',
      },
      {
        question: 'How much does a concrete dumpster rental cost?',
        answer:
          'Dedicated 10-yard clean-concrete dumpsters typically cost $300–$600 flat rate depending on your metro. Clean, unmixed concrete is crushed into recycled aggregate at much lower tipping fees than standard municipal trash.',
      },
      {
        question: 'Can I mix concrete, brick, and dirt in the same dumpster?',
        answer:
          'Ask your operator before loading. Some concrete recyclers accept clean concrete and brick together but reject dirt; others accept mixed inert fill (concrete, stone, brick, dirt) at a separate inert-fill rate. Never mix household trash, wood, or roots into a clean-load box.',
      },
      {
        question: 'How much concrete fits in a 10-yard dumpster?',
        answer:
          'A 10-yard heavy-debris container holds roughly 400–500 square feet of broken 4-inch-thick concrete slab (accounting for air gaps between chunks), or about 8–10 tons depending on moisture and local axle limits.',
      },
    ],
  },
  {
    slug: 'yard-waste-dumpster-rental',
    name: 'Yard Waste & Brush Dumpster Rental',
    shortLabel: 'Yard Waste',
    eyebrow: 'Green-waste & landscaping roll-offs',
    seoTitle: 'Yard Waste Dumpster Rental: Brush, Tree & Sod Pricing',
    seoDescription:
      'Rent a 10–20 yd yard waste dumpster ($250–$525) for branches, brush, storm debris, leaves & sod. Compare local green-waste haulers & clean-load rules.',
    tagline: '10–20 yard containers for tree trimming, storm cleanup, landscaping & sod',
    directAnswer:
      'A yard waste dumpster rental typically costs $250–$525 for a 10- to 20-yard container and handles tree branches, brush, leaves, shrubs, and storm debris. Keeping loads 100% clean green waste (no plastic bags, fencing, or household trash) often saves $50–$100 because local operators dump at compost and mulch facilities.',
    typicalPriceRange: '$250–$525',
    weightGuidance: '1–4 tons included (branches light · sod/stumps heavy)',
    leadTime: '1–2 days typical (longer after major wind storms)',
    recommendedSizeSlugs: ['10-yard', '15-yard', '20-yard'],
    bestFor: [
      'Large tree pruning, hedge removal, and backyard brush clearing',
      'Post-storm downed limbs, leaves, and windfall cleanup',
      'Landscaping overhauls, sod stripping, and mulch/shrub tear-outs',
      'Properties in states that ban green waste from regular household trash',
    ],
    watchOutFor: [
      'Never toss plastic trash bags, treated fence lumber, landscape fabric, or household trash into a clean green-waste dumpster; it voids compost pricing.',
      'Wet sod, soil-packed roots, and large tree stumps are far heavier than brush; use a 10-yard box for dirt/sod and confirm stump rules upfront.',
      'Cut branches into 4–6 ft sections so bulky limbs pack flat instead of eating up empty air space.',
    ],
    filterCriteria: { material: 'yard' },
    searchParams: { material: 'yard' },
    relatedGuideSlugs: [
      { slug: 'can-you-put-yard-waste-in-a-dumpster', label: 'Complete yard waste rules guide' },
      { slug: 'what-can-go-in-a-dumpster', label: 'Allowed & prohibited materials' },
      { slug: 'dumpster-size-guide', label: 'Choosing 10 vs. 15 vs. 20 yards' },
      { slug: 'how-much-do-dumpster-rentals-cost', label: '2027 dumpster rental prices' },
    ],
    faqs: [
      {
        question: 'What size dumpster is best for yard waste and brush?',
        answer:
          'A 15- or 20-yard dumpster is ideal for bulky branches, bushes, and storm limbs because yard brush takes up volume without weighing much. For heavy sod, dirt, or landscaping rock, choose a compact 10-yard container to stay under weight limits.',
      },
      {
        question: 'How much does a yard waste dumpster cost?',
        answer:
          'Most 10- to 20-yard yard waste dumpsters run $250–$525 for a 7-day rental. Clean green-waste loads (branches, leaves, and brush only) frequently cost $50–$100 less than mixed-debris dumpsters because compost yards charge lower tipping fees than landfills.',
      },
      {
        question: 'Can I put tree stumps and dirt in a yard waste dumpster?',
        answer:
          'Small logs and cut branches are widely accepted, while large tree stumps and heavy loads of dirt/sod often require a dedicated heavy-debris container or carry an extra stump fee. Disclose stumps and sod when requesting quotes.',
      },
      {
        question: 'Can I mix old wooden fencing with yard waste?',
        answer:
          'Not in a clean green-waste container. Pressure-treated wood, nails, and paint cannot go into municipal compost or mulch grinders. If you are removing both a fence and bushes, ask for a standard mixed-debris container instead.',
      },
    ],
  },
  {
    slug: 'roofing-dumpster-rental',
    name: 'Roofing & Shingle Dumpster Rental',
    shortLabel: 'Roofing',
    eyebrow: 'Shingle tear-off roll-offs',
    seoTitle: 'Roofing Dumpster Rental: Shingle Sizes, Weights & Cost',
    seoDescription:
      'Compare 10–30 yd roofing dumpster rentals ($300–$650) for asphalt shingle tear-offs. Calculate shingle weight by roofing squares & avoid tonnage overages.',
    tagline: 'Sized for asphalt shingle weight: 10, 15, 20 & 30 yard roofing roll-offs',
    directAnswer:
      'A roofing dumpster rental typically uses a 15- or 20-yard roll-off and costs $325–$600 for a standard single-layer residential roof tear-off. Asphalt shingles weigh 250–400 lbs per roofing square (100 sq ft), so matching container tonnage to your roof size and layer count is the key to avoiding expensive weight overages.',
    typicalPriceRange: '$300–$650',
    weightGuidance: '2–5 tons included (~250–400 lbs per roofing square)',
    leadTime: '1–2 days standard (book early after hail/wind storms)',
    recommendedSizeSlugs: ['10-yard', '15-yard', '20-yard', '30-yard'],
    bestFor: [
      'Single-layer 3-tab and architectural asphalt shingle roof replacements (15–30 squares)',
      'Multi-layer tear-offs, cedar shake, and synthetic underlayment disposal',
      'Roofing contractors needing driveway-safe drops close to the eaves',
      'Clean shingle recycling loads where local asphalt recyclers offer discounted rates',
    ],
    watchOutFor: [
      'Always calculate weight before sizing: 25 squares of architectural shingles weigh ~3.5–4.5 tons, and a double-layer tear-off doubles that weight.',
      'Ask if your operator offers clean-shingle recycling pricing (shingles + felt only, no wood decking, flashing, or coffee cups).',
      'Protect driveways and eaves by confirming exact truck drop placement so crews can chute or toss safely without damaging concrete.',
    ],
    filterCriteria: { material: 'roofing' },
    searchParams: { material: 'roofing' },
    relatedGuideSlugs: [
      { slug: 'dumpster-size-guide', label: 'Dumpster sizes & tonnage guide' },
      { slug: 'how-much-do-dumpster-rentals-cost', label: '2027 dumpster rental prices' },
      { slug: 'dumpster-rental-cost-factors', label: 'Avoid weight overage fees' },
      { slug: 'dumpster-trailer-vs-roll-off', label: 'Protecting residential driveways' },
    ],
    faqs: [
      {
        question: 'What size dumpster do I need for a roof replacement?',
        answer:
          'A 10- or 15-yard dumpster handles small single-layer roofs up to ~15–20 roofing squares (1,500–2,000 sq ft). A 20-yard roll-off is the standard size for 20–30 square single-layer roofs, while steep, oversized, or two-layer roofs (30+ squares) need a 20-yard heavy box or 30-yard container with confirmed tonnage.',
      },
      {
        question: 'How much do roofing shingles weigh per square?',
        answer:
          'Standard 3-tab asphalt shingles weigh roughly 230–250 lbs per roofing square (100 sq ft), while heavier architectural/dimensional shingles run 300–400+ lbs per square. A 25-square architectural roof weighs roughly 4 to 5 tons once underlayment and nails are included.',
      },
      {
        question: 'How much does a roofing dumpster rental cost?',
        answer:
          'Most 15- and 20-yard roofing dumpsters run $325–$600 including 2–4 tons of disposal. Clean-shingle recycling loads (no plywood, metal flashing, or trash mixed in) often price lower than mixed construction containers.',
      },
      {
        question: 'Can I put old plywood decking and gutter debris in a roofing dumpster?',
        answer:
          'Yes in a standard mixed-C&D roll-off, though adding wet sheathing increases weight. If you booked a discounted clean-shingle recycling rate, keep wood decking, gutters, and trash out of the container so the load isn’t downgraded to mixed landfill rates.',
      },
    ],
  },
  {
    slug: 'demolition-dumpster-rental',
    name: 'Demolition Dumpster Rental',
    shortLabel: 'Demolition',
    eyebrow: 'Heavy-duty tear-down containers',
    seoTitle: 'Demolition Dumpster Rental: 20–40 Yd Heavy Roll-Offs',
    seoDescription:
      'Rent a heavy-duty demolition dumpster ($350–$900+) for garage tear-downs, deck demo, interior gut-outs & structural wrecking. Compare local haulers direct.',
    tagline: '20, 30 & 40 yard steel roll-offs for gut-outs, shed/garage tear-downs & structural demo',
    directAnswer:
      'A demolition dumpster rental uses heavy-gauge 20-, 30-, or 40-yard steel roll-offs ($350–$900+ per haul) for interior gut-outs, deck/garage tear-downs, and structural wrecking. Separating dense masonry and concrete into dedicated 10-yard heavy boxes while putting wood, drywall, and siding in 30–40 yard boxes keeps total disposal costs lowest.',
    typicalPriceRange: '$350–$900+',
    weightGuidance: '3–6+ tons included · split dense masonry into 10-yd boxes',
    leadTime: '1–2 days · multi-haul swaps available',
    recommendedSizeSlugs: ['20-yard', '30-yard', '40-yard', '10-yard'],
    bestFor: [
      'Full interior gut remodels (plaster, lath, drywall, cabinets, flooring)',
      'Detached garage, barn, shed, and large wooden deck demolition',
      'Commercial strip-outs, retail demo, and fire/water restoration tear-outs',
      'Multi-haul residential or light commercial wrecking sites',
    ],
    watchOutFor: [
      'Older pre-1980 homes may require asbestos testing and abatement before demolition debris is accepted at local landfills. Confirm municipal rules before swinging a sledgehammer.',
      'Do not drop heavy concrete chunks from excavators into a container floor from height; load gently or use a heavy-duty steel floor box to prevent damage charges.',
      'Separate concrete foundations and chimneys into a dedicated 10-yard heavy box rather than overloading a 30- or 40-yard demolition dumpster.',
    ],
    filterCriteria: { material: 'construction' },
    searchParams: { material: 'construction' },
    relatedGuideSlugs: [
      { slug: 'what-can-go-in-a-dumpster', label: 'Hazardous & prohibited demo items' },
      { slug: 'how-much-do-dumpster-rentals-cost', label: '2027 dumpster rental prices' },
      { slug: 'dumpster-permits-overview', label: 'Street & job-site permit rules' },
      { slug: 'residential-vs-commercial', label: 'Contractor swap & account guide' },
    ],
    faqs: [
      {
        question: 'What size dumpster do I need for demolition?',
        answer:
          'Use a 15- or 20-yard container for deck demolition, shed tear-downs, or single-room gut-outs. Choose a 30-yard box for detached garage demolition or whole-home interior gut jobs, and a 40-yard container (often with multiple swaps) for commercial strip-outs and full structure tear-downs.',
      },
      {
        question: 'How much does a demolition dumpster cost?',
        answer:
          'A 20- to 40-yard demolition roll-off typically costs $350–$900+ per haul with 3–6 tons included. Heavy plaster, tile, or wet framing can add $45–$100+ per extra ton above your base allowance.',
      },
      {
        question: 'Can I put plaster, lath, and old siding in a demolition dumpster?',
        answer:
          'Yes. Standard wood framing, plaster, lath, drywall, vinyl/wood siding, and windows are accepted in demolition roll-offs. However, asbestos siding/floor tiles, lead-contaminated abatement waste, and fluorescent light ballasts require licensed hazardous disposal.',
      },
      {
        question: 'How should I handle concrete foundations during a demolition job?',
        answer:
          'Keep broken concrete slabs, footings, and masonry separate in a dedicated 10-yard heavy-debris container. Putting concrete at the bottom of a 30- or 40-yard mixed demolition box quickly pushes total weight past legal road limits.',
      },
    ],
  },
];

export function getAllServiceSpecs(): readonly DumpsterServiceSpec[] {
  return SERVICE_SPECS;
}

export function getServiceSpecBySlug(slug: string): DumpsterServiceSpec | null {
  const normalized = slug.trim().toLowerCase();
  return SERVICE_SPECS.find((s) => s.slug === normalized) ?? null;
}

const MATERIAL_SERVICE_SLUGS: Partial<Record<MaterialId, string>> = {
  construction: 'construction-dumpster-rental',
  concrete: 'concrete-dumpster-rental',
  yard: 'yard-waste-dumpster-rental',
  roofing: 'roofing-dumpster-rental',
  household: 'residential-dumpster-rental',
};

/**
 * Map a material/debris ID (e.g. `concrete`, `roofing`, `yard`, `construction`, `household`)
 * to its corresponding `/services/$slug` page when one exists. Returns null for materials
 * without a dedicated service hub (e.g. `mixed`).
 */
export function serviceSlugForMaterial(material: string): string | null {
  const normalized = material.trim().toLowerCase() as MaterialId;
  const slug =
    MATERIAL_SERVICE_SLUGS[normalized] ??
    SERVICE_SPECS.find((s) => s.filterCriteria.material === normalized)?.slug ??
    null;
  return slug && getServiceSpecBySlug(slug) ? slug : null;
}
