-- Replace boilerplate pricing/permit copy and leaked "before publishing" TODO notes across
-- all 27 indexed priority cities, and strip any remaining TODO text from unindexed city rows.

UPDATE cities
SET
  typical_pricing_notes = 'Chicago-area roll-off rentals typically run $370–$650 for 10–20 yard containers and $500–$850 for 30–40 yard boxes, including 7 days and 2–4 tons. Suburban deliveries often price lower than dense downtown drops due to transfer station tipping fees and staging time.',
  local_permit_summary = 'Placing a dumpster on a Chicago street, sidewalk, or public alley requires a Chicago Department of Transportation (CDOT) Public Way Use / Refuse Container permit—usually pulled by a city-licensed hauler. Private driveway placement typically does not require a city permit.',
  special_rules = 'Tight Chicago alleys, overhead utility lines, and winter snow-route parking bans can restrict truck access. Confirm alley width and whether your hauler carries a City of Chicago private scavenger license before delivery.',
  updated_at = datetime('now')
WHERE state_slug = 'il' AND slug = 'chicago';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'New York City dumpster rentals typically run $635–$1,100+ depending on borough, container size, and transfer-station disposal fees. Mini 10-yard and 20-yard roll-offs are most common for brownstone and apartment cleanouts, with lower tonnage caps than suburban markets.',
  local_permit_summary = 'Street placement in the five boroughs requires a NYC Department of Transportation (NYC DOT) Construction Activity / Container permit, and haulers must be registered with the NYC Business Integrity Commission (BIC). Private driveways and gated lots do not require a DOT street permit.',
  special_rules = 'Alternate-side parking rules, low parkway overpasses, and narrow residential blocks make live-load service (driver waits while you load) a popular alternative when street permits are tight. Confirm borough coverage and live-load rates up front.',
  updated_at = datetime('now')
WHERE state_slug = 'ny' AND slug = 'new-york';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Philadelphia roll-off rentals generally range from $415–$750 for 10–20 yard dumpsters and up to $900–$1,300 for 30–40 yard commercial loads. Center City and dense rowhome neighborhoods can carry higher delivery and disposal fees than Main Line or collar-county suburbs.',
  local_permit_summary = 'Street placement in Philadelphia requires a Right-of-Way / Dumpster License or Temporary No-Parking permit through the Philadelphia Streets Department and L&I, plus reflective safety markers. Private driveways and off-street pads typically do not require a street permit.',
  special_rules = 'Narrow South Philly and Fairmount rowhome streets often limit containers to 10–15 yards or require a permit-reserved curb lane. Share street width and overhead wire clearance with your hauler before scheduling.',
  updated_at = datetime('now')
WHERE state_slug = 'pa' AND slug = 'philadelphia';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Jacksonville dumpster rentals typically cost $299–$620 for standard 10–30 yard residential roll-offs (7–10 day rental with 2–4 tons included). Duval County landfill tipping rates are generally lower than South Florida, keeping local flat-rate bundles competitive.',
  local_permit_summary = 'Street or right-of-way placement in Jacksonville requires a Right-of-Way permit from the City of Jacksonville Public Works Department. Most residential projects use private driveways, which do not require a municipal permit—though HOA approval may apply in planned communities.',
  special_rules = 'Sandy soils near the beaches and heavy summer rain can soften unpaved yards; request driveway boards under the steel rails and avoid placing heavy containers on saturated turf or near septic drain fields.',
  updated_at = datetime('now')
WHERE state_slug = 'fl' AND slug = 'jacksonville';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Seattle-area roll-off rentals typically range from $375–$675 for 10–20 yard containers and $550–$900 for 30–40 yard loads. King County transfer station tipping fees and mandatory C&D recycling rules make sorting clean wood, metal, or concrete worthwhile.',
  local_permit_summary = 'Placing a dumpster on a Seattle city street or planting strip requires a Seattle Department of Transportation (SDOT) Street Use / Public Space permit. Private driveway or job-site placement generally does not require an SDOT permit.',
  special_rules = 'Steep hills in Queen Anne, West Seattle, and Capitol Hill plus narrow alleyways require confirming truck grade clearance. Seattle also bans recyclable cardboard, metal, and unpainted wood from mixed landfill loads on many projects—ask about C&D sorting.',
  updated_at = datetime('now')
WHERE state_slug = 'wa' AND slug = 'seattle';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Indianapolis roll-off dumpster rentals commonly run $350–$550 for 10–20 yard containers and $475–$725 for 30–40 yard boxes, typically including 7–14 days and 2–4 tons. Flat-rate local haulers in Marion and surrounding counties often beat national broker quotes by $100+.',
  local_permit_summary = 'Street or sidewalk placement in Indianapolis requires a Right-of-Way Occupancy permit from the City of Indianapolis Department of Business and Neighborhood Services (BNS). Private driveway placement does not require a city permit.',
  special_rules = 'Ask for wooden planks under container rollers on older concrete or asphalt driveways, especially during spring freeze-thaw cycles. Confirm whether your address falls inside Marion County or a neighboring suburb like Carmel, Fishers, or Greenwood for permit jurisdiction.',
  updated_at = datetime('now')
WHERE state_slug = 'in' AND slug = 'indianapolis';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'San Antonio dumpster rentals typically cost $325–$600 for 10–20 yard residential roll-offs and $475–$750 for 30–40 yard construction boxes. Heavy materials like caliche, dirt, roofing shingles, and concrete are priced with stricter weight caps or dedicated clean-load boxes.',
  local_permit_summary = 'Placing a dumpster on a San Antonio public street or right-of-way requires a Right-of-Way / Street Use permit through the City of San Antonio Public Works Department. Driveway placement on private property typically requires no city permit, though Bexar County HOAs may set duration limits.',
  special_rules = 'Suburban HOA subdivisions often require advance architectural notice and restrict dumpsters to 7–14 days. In summer heat, schedule morning drops when asphalt driveways are cooler and use plywood protection to prevent wheel impressions.',
  updated_at = datetime('now')
WHERE state_slug = 'tx' AND slug = 'san-antonio';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Oklahoma City roll-off rentals generally run $375–$600 for 10–20 yard dumpsters and $475–$750 for 30–40 yard containers, typically including 7–10 days and 2–4 tons. Storm-debris surges after hail or wind events can tighten next-day availability across OKC, Edmond, and Norman.',
  local_permit_summary = 'Placing a container in the street or public right-of-way requires approval from the City of Oklahoma City Public Works Department (or the local suburb municipality). Private driveway placement usually needs no municipal permit.',
  special_rules = 'After Oklahoma hailstorms, roofing tear-offs spike demand for 20- and 30-yard boxes—book 2–3 days ahead when possible and confirm exact shingle weight limits, since multi-layer roofs easily exceed standard 2-ton caps.',
  updated_at = datetime('now')
WHERE state_slug = 'ok' AND slug = 'oklahoma-city';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Nashville dumpster rentals typically run $365–$625 for 10–20 yard residential containers and $500–$825 for 30–40 yard construction roll-offs. Davidson County and Williamson County infill projects see strong demand, so comparing all-in tonnage allowances prevents surprise landfill overages.',
  local_permit_summary = 'Street placement in Metro Nashville requires a Right-of-Way / Temporary Occupancy permit through the Nashville Department of Transportation (NDOT). Private driveway placement generally does not require a permit, though historic overlays and HOAs may have placement rules.',
  special_rules = 'Narrow East Nashville and Germantown streets, sloped driveways, and low tree canopy can restrict 30- and 40-yard trucks. Confirm overhead clearance and ask for driveway-safe rubber-wheel or board-protected drop options.',
  updated_at = datetime('now')
WHERE state_slug = 'tn' AND slug = 'nashville';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Providence and Rhode Island dumpster rentals typically cost $450–$650 for 10–20 yard containers and $625–$900 for 30-yard boxes. Higher New England landfill and transfer-station tipping fees make included weight limits (usually 1.5–3 tons) the single biggest cost driver.',
  local_permit_summary = 'Street or sidewalk placement in Providence requires a Dumpster / Street Occupancy permit from the Providence Department of Public Works (DPW), and surrounding cities like Cranston, Warwick, and Pawtucket issue their own ROW permits. Private driveway drops typically do not need a permit.',
  special_rules = 'Historic College Hill, Federal Hill, and multi-family triple-decker driveways are often tight—measure driveway width (10+ ft needed) and overhead utility lines before ordering, and consider a compact 10- or 15-yard roll-off.',
  updated_at = datetime('now')
WHERE state_slug = 'ri' AND slug = 'providence';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Minneapolis–St. Paul dumpster rentals typically range from $350–$600 for 10–20 yard containers and $500–$800 for 30-yard roll-offs. Hennepin and Ramsey County solid waste fees and Minnesota recycling surcharges are usually itemized on all-in quotes.',
  local_permit_summary = 'Street or alley placement in Minneapolis requires an Obstruction / Dumpster permit from Minneapolis Public Works (with separate rules in St. Paul and suburban cities). Private driveway placement typically requires no city permit.',
  special_rules = 'Minneapolis winter snow emergencies prohibit unpermitted street containers and can delay swaps; spring seasonal road weight restrictions also affect heavy concrete/dirt hauls. Request plywood protection on brick or stamped driveways.',
  updated_at = datetime('now')
WHERE state_slug = 'mn' AND slug = 'minneapolis';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Birmingham dumpster rentals generally run $325–$550 for 10–20 yard residential containers and $450–$700 for 30–40 yard construction boxes. Local haulers serving Jefferson and Shelby counties typically include 7–10 days and 2–3 tons in base pricing.',
  local_permit_summary = 'Placing a dumpster on a public street in Birmingham requires a Right-of-Way / Street Obstruction permit from the City of Birmingham Department of Transportation (BDOT) or the applicable Jefferson/Shelby County municipality. Private driveway placement usually needs no permit.',
  special_rules = 'Hilly terrain in Mountain Brook, Vestavia Hills, and Homewood plus mature tree canopy can limit roll-off truck tilt height. Share driveway slope and overhead clearance details when requesting quotes.',
  updated_at = datetime('now')
WHERE state_slug = 'al' AND slug = 'birmingham';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Washington, DC roll-off rentals typically run $425–$750 for 10–20 yard dumpsters and $600–$950 for 30-yard boxes. Tight urban staging, District disposal rules, and surrounding Maryland/Northern Virginia hauling distances drive final quotes.',
  local_permit_summary = 'Placing a dumpster on a DC street, curb lane, or public alley requires a District Department of Transportation (DDOT) Public Space Occupancy permit (plus posted Emergency No-Parking signs). Private off-street pads and driveways do not require a DDOT permit.',
  special_rules = 'DC rowhouse alleys and residential permit-parking zones frequently require compact 10–15 yard containers or live-load pickups. Apply for DDOT Public Space permits several business days in advance so signs can be posted 72 hours prior.',
  updated_at = datetime('now')
WHERE state_slug = 'dc' AND slug = 'washington';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Boston dumpster rentals typically run $525–$825 for 10–20 yard containers and $700–$1,050+ for 30-yard roll-offs due to high Massachusetts transfer-station tipping rates. Confirm exact included tonnage (often 1.5–3 tons) and mattress/appliance surcharges up front.',
  local_permit_summary = 'Placing a dumpster on a Boston street requires a Street Occupancy permit from the Boston Public Works Department (PWD) along with temporary No-Parking signs. Private driveways do not require a city permit, though neighborhood associations may restrict hours.',
  special_rules = 'Massachusetts waste bans prohibit mattresses, textiles, metal, and certain C&D materials from standard landfill loads—ask your hauler what can be mixed. Narrow South End, Back Bay, and Somerville streets often require 10–15 yard boxes.',
  updated_at = datetime('now')
WHERE state_slug = 'ma' AND slug = 'boston';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Charlotte roll-off rentals typically range from $330–$575 for 10–20 yard residential dumpsters and $450–$725 for 30–40 yard construction containers. Mecklenburg County landfill rates and included tonnage (usually 2–4 tons) determine whether flat-rate bundles beat per-ton billing.',
  local_permit_summary = 'Street placement in Charlotte requires a Right-of-Way / Street Use permit through the Charlotte Department of Transportation (CDOT). Private driveway placement typically needs no city permit, though HOAs in Ballantyne, Lake Norman, and South Charlotte often limit placement windows.',
  special_rules = 'Fast-growing Charlotte remodel corridors mean booking 2–3 days ahead secures preferred delivery windows. Ask for wooden boards under container rollers to protect stamped concrete or sloped suburban driveways.',
  updated_at = datetime('now')
WHERE state_slug = 'nc' AND slug = 'charlotte';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Louisville dumpster rentals typically cost $285–$525 for 10–20 yard residential containers and $425–$675 for 30–40 yard boxes, making it one of the more affordable Midwest/South metros. Base rates usually cover 7–10 days and 2–3 tons.',
  local_permit_summary = 'Placing a dumpster on a Louisville Metro public street or alley requires an Encroachment / Right-of-Way permit from Louisville Metro Public Works. Private driveway placement does not require a municipal permit.',
  special_rules = 'Older neighborhoods like the Highlands, Germantown, and Old Louisville have narrow alleys and tight street parking; verify truck turning radius and overhead branches before delivery, and confirm whether Southern Indiana service adds a bridge surcharge.',
  updated_at = datetime('now')
WHERE state_slug = 'ky' AND slug = 'louisville';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Portland-area dumpster rentals commonly run $275–$575 for 10–20 yard containers and $475–$775 for 30-yard roll-offs. Metro Portland transfer station fees and regional recycling/asbestos-testing requirements for pre-2004 remodel debris can impact total cost.',
  local_permit_summary = 'Placing a drop box on a Portland city street requires a Temporary Street Use Permit (TSUP) from the Portland Bureau of Transportation (PBOT). Private driveway placement typically needs no PBOT permit.',
  special_rules = 'Oregon DEQ rules require an asbestos survey before disposing of many residential renovation materials in older homes—check with your hauler before loading drywall, plaster, or flooring. Wet winters also call for tarping loads to avoid water-weight overages.',
  updated_at = datetime('now')
WHERE state_slug = 'or' AND slug = 'portland';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'San Francisco dumpster rentals typically run $475–$900+ for 10–20 yard debris boxes due to Bay Area landfill fees, mandatory C&D recycling diversion, and tight urban logistics. Confirm whether clean-load sorting (concrete, dirt, or wood) reduces your rate.',
  local_permit_summary = 'Street placement in San Francisco requires a Debris Box / Street Space permit from San Francisco Public Works (SFPW) plus SFMTA temporary tow-away signage—and haulers must be city-registered. Private off-street driveways do not need a street-space permit.',
  special_rules = 'Steep San Francisco grades, narrow Victorian streets, and mandatory C&D recycling rules (SF Environment) make confirming box dimensions, chock/blocking requirements, and registered C&D facility receipts essential before booking.',
  updated_at = datetime('now')
WHERE state_slug = 'ca' AND slug = 'san-francisco';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Kansas City dumpster rentals typically run $299–$550 for 10–20 yard residential roll-offs and $425–$675 for 30–40 yard boxes across both the Missouri and Kansas sides of the metro. Most quotes include 7–10 days and 2–4 tons.',
  local_permit_summary = 'Street placement in Kansas City, MO requires a Right-of-Way / Traffic Control permit from KCMO Public Works, while Kansas-side cities (Overland Park, Olathe, KCK) have separate municipal ROW rules. Private driveway placement usually needs no permit.',
  special_rules = 'Confirm whether your property is in MO or KS and check suburban HOA rules in Johnson County before scheduling. For driveway drops on older concrete, request wood cribbing under the container rails.',
  updated_at = datetime('now')
WHERE state_slug = 'mo' AND slug = 'kansas-city';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'New Orleans dumpster rentals generally cost $350–$625 for 10–20 yard containers and $500–$775 for 30–40 yard roll-offs. Storm-season cleanups and historic renovation debris can affect turnaround times across Orleans, Jefferson, and St. Tammany parishes.',
  local_permit_summary = 'Placing a dumpster on a New Orleans street or sidewalk requires a Sidewalk/Street Use permit from the City of New Orleans Department of Safety and Permits (with separate rules in Metairie/Jefferson Parish). Private property placement usually does not require a city permit.',
  special_rules = 'Historic French Quarter, Marigny, and Uptown streets have tight turns, low live-oak limbs, and limited curb space—10- and 15-yard containers fit best. Keep loads tarped during Gulf rainstorms to avoid excess water weight.',
  updated_at = datetime('now')
WHERE state_slug = 'la' AND slug = 'new-orleans';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Baltimore-area roll-off rentals typically range from $409–$675 for 10–20 yard containers and $550–$850 for 30-yard boxes. City transfer-station fees and Baltimore County vs. Baltimore City hauling zones are the primary pricing variables.',
  local_permit_summary = 'Street placement inside Baltimore City requires a Right-of-Way / Dumpster permit from the Baltimore City Department of Transportation (BCDOT). Private driveway placement typically does not require a permit.',
  special_rules = 'Rowhome blocks in Canton, Federal Hill, and Fells Point have narrow streets and permit-only parking—confirm curb width and reflective cone/barricade rules with your hauler before placing a street container.',
  updated_at = datetime('now')
WHERE state_slug = 'md' AND slug = 'baltimore';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Las Vegas dumpster rentals typically cost $325–$575 for 10–20 yard residential containers and $450–$725 for 30–40 yard construction boxes across Las Vegas, Henderson, and North Las Vegas. Heavy desert rock, gravel, and pool-demo concrete require dedicated heavy-debris boxes.',
  local_permit_summary = 'Street or right-of-way placement requires an Encroachment / Barricade permit from the City of Las Vegas, Clark County, or Henderson depending on jurisdiction. Private driveway placement usually requires no municipal permit, though master-planned HOAs are strict.',
  special_rules = 'Summerlin, Green Valley, and other valley HOAs frequently require written approval and restrict street parking of roll-offs. In extreme summer heat, confirm morning drop windows and ask for boards under rollers on softened asphalt.',
  updated_at = datetime('now')
WHERE state_slug = 'nv' AND slug = 'las-vegas';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Columbus dumpster rentals commonly range from $275–$525 for 10–20 yard containers and $425–$675 for 30–40 yard roll-offs across Franklin and surrounding counties, typically including 7–10 days and 2–4 tons. Local Central Ohio haulers often offer flat-rate residential cleanout packages.',
  local_permit_summary = 'Placing a dumpster on a Columbus city street or alley requires a Right-of-Way Occupancy permit from the City of Columbus Department of Public Service (suburbs like Dublin, Westerville, and Grove City maintain their own rules). Private driveways generally need no permit.',
  special_rules = 'Tight German Village, Victorian Village, and Short North alleys favor 10- to 15-yard driveway-friendly boxes. Ask about driveway boards and confirm weight limits before loading roofing shingles or brick.',
  updated_at = datetime('now')
WHERE state_slug = 'oh' AND slug = 'columbus';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Hartford and Central Connecticut dumpster rentals typically run $499–$750 for 10–20 yard containers and $650–$950 for 30-yard roll-offs. Higher Northeast transfer-station tipping rates mean included weight limits (typically 1.5–3 tons) matter more than headline base prices.',
  local_permit_summary = 'Placing a container on a public street in Hartford requires a Right-of-Way / Street Obstruction permit from the Hartford Department of Public Works (West Hartford, East Hartford, and nearby towns issue separate local permits). Driveway placement usually needs no permit.',
  special_rules = 'Connecticut disposal facilities charge extra for mattresses, electronics, tires, and appliances with Freon—keep those separate. In winter, clear snow and ice from the drop zone so roll-off trucks can back in safely.',
  updated_at = datetime('now')
WHERE state_slug = 'ct' AND slug = 'hartford';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Manchester and Southern New Hampshire dumpster rentals typically run $425–$675 for 10–20 yard residential containers and $575–$875 for 30-yard boxes. Compare included tonnage and per-ton overage fees carefully, as New England landfill tipping fees vary widely by facility.',
  local_permit_summary = 'Placing a dumpster on a Manchester city street or sidewalk requires an Encumbrance / Right-of-Way permit from the Manchester Department of Public Works (DPW). Private driveway placement typically does not require a municipal permit.',
  special_rules = 'Winter snowbanks and spring mud-season road postings in New Hampshire can restrict heavy trucks on unpaved or rural drives—confirm seasonal access and request boards for paved driveways.',
  updated_at = datetime('now')
WHERE state_slug = 'nh' AND slug = 'manchester';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Detroit-area dumpster rentals typically range from $350–$575 for 10–20 yard containers and $475–$750 for 30–40 yard roll-offs across Wayne, Oakland, and Macomb counties. Most local haulers include 7–10 days and 2–4 tons in standard flat-rate quotes.',
  local_permit_summary = 'Street placement in the City of Detroit requires a Right-of-Way / Dumpster permit from the Detroit Department of Public Works (DPW), while suburbs like Royal Oak, Dearborn, and Troy have their own ROW permits. Private driveway drops typically need no permit.',
  special_rules = 'Older metro driveways and brick pavers benefit from plywood or rubber-wheel trailer options—confirm driveway protection up front. During winter freezes, clear snow from the drop area before delivery and pickup.',
  updated_at = datetime('now')
WHERE state_slug = 'mi' AND slug = 'detroit';--> statement-breakpoint

UPDATE cities
SET
  typical_pricing_notes = 'Sioux Falls dumpster rentals generally run $300–$525 for 10–20 yard residential roll-offs and $425–$650 for 30-yard containers, with 7–10 day rental periods and generous local weight allowances. Minnehaha and Lincoln county haulers typically quote straightforward flat rates.',
  local_permit_summary = 'Placing a container in a Sioux Falls public street or right-of-way requires a Right-of-Way / Street Obstruction permit from City of Sioux Falls Public Works (and reflective markers). Private driveway placement usually requires no permit.',
  special_rules = 'Sioux Falls snow-alert ordinances require clearing streets promptly during winter storms, making driveway placement strongly preferred from November through April. Confirm concrete/asphalt clean-load rates for heavy driveway or patio demo.',
  updated_at = datetime('now')
WHERE state_slug = 'sd' AND slug = 'sioux-falls';--> statement-breakpoint

-- Safety net: strip any leftover internal "Verify local ROW permit rules before publishing."
-- text from unindexed city rows so it can never surface if those cities gain operators later.
UPDATE cities
SET
  local_permit_summary = TRIM(REPLACE(local_permit_summary, 'Verify local ROW permit rules before publishing.', 'Confirm local municipal right-of-way permit rules for street placement.')),
  updated_at = datetime('now')
WHERE local_permit_summary LIKE '%before publishing%';
