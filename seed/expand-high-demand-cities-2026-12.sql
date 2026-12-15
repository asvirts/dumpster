-- High-demand US metro city expansion (28 metros identified via Dec 2026 keyword research)
-- Idempotent: uses INSERT OR IGNORE so existing city rows are untouched.
-- Cities remain noindexed until at least one verified local operator is linked via
-- /admin/operators/new or CSV import (per src/routes/_public/dumpster-rental.$state.$city.tsx).
--
-- Run locally:
--   bunx wrangler d1 execute dumpsterlocal --local --file=./seed/expand-high-demand-cities-2026-12.sql
-- Run remotely:
--   bunx wrangler d1 execute dumpsterlocal --remote --file=./seed/expand-high-demand-cities-2026-12.sql

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-cincinnati', 'Cincinnati', 'OH', 'cincinnati', 'oh', 39.1031, -84.5120,
 'Placing a dumpster on a public street or sidewalk in Cincinnati requires a Street Occupancy / Right-of-Way permit from the City of Cincinnati Department of Transportation & Engineering (DOTE). Private driveway placement does not require a city permit.',
 'Cincinnati roll-off dumpster rentals typically cost $325–$575 for 10–20 yard residential containers and $450–$725 for 30–40 yard construction boxes (7–10 days, 2–4 tons included). Hamilton County and Northern Kentucky transfer rates keep independent local quotes competitive.',
 'Steep hillside driveways in Mount Adams, Clifton, and Hyde Park plus narrow urban alleys can restrict 30- and 40-yard roll-off trucks. Confirm driveway grade and overhead tree clearance before delivery.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-colorado-springs', 'Colorado Springs', 'CO', 'colorado-springs', 'co', 38.8339, -104.8214,
 'Street or right-of-way placement in Colorado Springs requires a Revocable / Right-of-Way Use permit through Colorado Springs Public Works (Development Review Enterprise). Private driveway drops require no municipal permit, though HOA rules may apply.',
 'Colorado Springs dumpster rentals generally run $350–$600 for 10–20 yard residential roll-offs and $475–$775 for 30–40 yard boxes, including 7–10 days and 2–4 tons. Hail-storm roofing seasons can temporarily tighten next-day container supply.',
 'High winds along the Front Range make securing loose insulation, cardboard, and tarps essential. Foothill driveways west of I-25 can have steep grades that favor 10–15 yard roll-offs or rubber-wheel trailers.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-rochester-ny', 'Rochester', 'NY', 'rochester', 'ny', 43.1566, -77.6088,
 'Street placement in Rochester requires a Street Use / Obstruction permit from the City of Rochester Department of Environmental Services (DES). Private driveways and off-street pads generally do not need a municipal permit.',
 'Rochester roll-off dumpster rentals typically cost $350–$600 for 10–20 yard containers and $475–$750 for 30-yard boxes. Monroe County tipping fees and New York e-waste/mattress disposal rules make disclosing restricted items upfront important.',
 'Lake-effect winter snow routes and alternate-side parking restrict curb placement from November through April. Ask for plywood driveway boards during spring freeze-thaw months.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-knoxville', 'Knoxville', 'TN', 'knoxville', 'tn', 35.9606, -83.9207,
 'Placing a container in a public street or right-of-way in Knoxville requires a Temporary Street Closure / Right-of-Way permit from the City of Knoxville Engineering Department. Private driveway placement needs no city permit.',
 'Knoxville dumpster rentals commonly run $300–$550 for 10–20 yard residential roll-offs and $450–$725 for 30–40 yard boxes with 7–14 days and 2–4 tons included. Competitive Knox County disposal rates keep local flat-rate quotes affordable.',
 'Hilly suburban lots and mature tree canopy in Sequoyah Hills and West Knoxville can limit roll-off truck tilt height; share driveway slope and overhead wire clearance when booking.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-san-diego', 'San Diego', 'CA', 'san-diego', 'ca', 32.7157, -117.1611,
 'Placing a dumpster on a public street or curb lane in San Diego requires a Traffic Control / Right-of-Way permit through the City of San Diego Development Services Department (DSD), and franchise haulers handle most city-limits street drops. Private property placement usually needs no street permit.',
 'San Diego dumpster rentals typically range from $425–$750 for 10–20 yard containers and $600–$975 for 30–40 yard boxes. California C&D recycling diversion rules and Miramar Landfill fees drive local pricing.',
 'California strictly bans mattresses, e-waste, and green waste from mixed landfill loads, and many San Diego projects require C&D recycling documentation for building permits. Confirm diversion weight tickets before booking.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-sacramento', 'Sacramento', 'CA', 'sacramento', 'ca', 38.5816, -121.4944,
 'Street placement in Sacramento requires a Revocable / Encroachment permit from the City of Sacramento Public Works Department (and city-franchised C&D haulers apply inside city limits). Private driveway drops generally do not require a street permit.',
 'Sacramento roll-off rentals typically cost $375–$675 for 10–20 yard containers and $525–$875 for 30–40 yard boxes. Sacramento County C&D recycling and clean green-waste sorting can lower tipping fees compared to mixed loads.',
 'California prohibits mattresses, TVs, appliances, and hazardous materials in standard roll-offs. In summer triple-digit heat, request plywood protection under steel rails to avoid indenting hot asphalt driveways.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-syracuse', 'Syracuse', 'NY', 'syracuse', 'ny', 43.0481, -76.1474,
 'Placing a roll-off container on a Syracuse public street requires a Street Obstruction / Right-of-Way permit through the City of Syracuse Department of Public Works (DPW). Private driveway placement does not require a city permit.',
 'Syracuse dumpster rentals generally run $350–$575 for 10–20 yard residential containers and $475–$750 for 30-yard boxes. Onondaga County OCRRA disposal fees and NY electronics bans apply to local hauls.',
 'Heavy Syracuse snowfall restricts street placement during winter odd/even parking rules; keep a cleared, plowed driveway pad ready so drivers can safely unload and retrieve containers.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-toledo', 'Toledo', 'OH', 'toledo', 'oh', 41.6528, -83.5379,
 'Street or alley placement in Toledo requires a Right-of-Way / Street Obstruction permit from the City of Toledo Division of Engineering and Construction Management. Private driveway placement needs no city permit.',
 'Toledo roll-off dumpster rentals typically cost $295–$525 for 10–20 yard residential boxes and $425–$675 for 30–40 yard containers, making Lucas County one of the more affordable Midwest markets.',
 'Older residential neighborhoods often have narrow single-car driveways and low utility lines; 10-, 12-, and 15-yard driveway-safe boxes are the easiest fit.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-dayton', 'Dayton', 'OH', 'dayton', 'oh', 39.7589, -84.1916,
 'Placing a dumpster on a Dayton street requires a Right-of-Way / Obstruction permit through the City of Dayton Department of Public Works (or the relevant Montgomery/Greene County suburb). Private driveway drops need no permit.',
 'Dayton dumpster rentals typically run $300–$550 for 10–20 yard roll-offs and $450–$700 for 30–40 yard boxes with 7–10 days and 2–4 tons included.',
 'Confirm whether your address is in Dayton proper or a surrounding suburb like Kettering, Beavercreek, or Centerville for street-permit and HOA guidelines, and request driveway boards on older concrete.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-el-paso', 'El Paso', 'TX', 'el-paso', 'tx', 31.7619, -106.4850,
 'Street placement in El Paso requires a Right-of-Way / Temporary Traffic Control permit through the City of El Paso Streets and Maintenance Department. Private driveways and lots require no municipal street permit.',
 'El Paso roll-off rentals commonly range from $300–$550 for 10–20 yard residential containers and $450–$725 for 30–40 yard boxes. Clean concrete, adobe/brick, and dirt loads require dedicated heavy-debris pricing.',
 'Desert winds can blow lightweight trash out of open containers — weigh down plastic and cardboard and keep loads strictly below the top rim so haulers can tarp securely.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-san-jose', 'San Jose', 'CA', 'san-jose', 'ca', 37.3382, -121.8863,
 'Street placement in San Jose requires an Encroachment / Street Use permit from the City of San Jose Department of Transportation (DOT), and C&D debris boxes inside city limits must use city-authorized haulers. Private driveway drops avoid street permits.',
 'San Jose and Silicon Valley dumpster rentals typically run $475–$850 for 10–20 yard containers and $675–$1,150+ for 30–40 yard commercial boxes due to high Bay Area transfer-station tipping and C&D sorting fees.',
 'San Jose enforces strict Construction & Demolition Diversion Deposit (CDDD) requirements on permitted remodels — confirm your hauler uses a certified C&D processing facility and provides scale diversion receipts.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-tucson', 'Tucson', 'AZ', 'tucson', 'az', 32.2226, -110.9747,
 'Placing a dumpster on a Tucson public street requires a Right-of-Way / Barricade permit from the City of Tucson Department of Transportation and Mobility (DTM). Private driveway placement requires no city permit.',
 'Tucson roll-off dumpster rentals typically cost $300–$550 for 10–20 yard containers and $450–$725 for 30–40 yard boxes (7–14 days, 2–4 tons included). Heavy rock, gravel, and desert landscaping fill require dedicated 10-yard clean-load boxes.',
 'Gravel driveways and HOA subdivisions in Oro Valley and Marana often require boards under container skids and advance HOA notice; schedule morning drops during peak summer heat.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-akron', 'Akron', 'OH', 'akron', 'oh', 41.0814, -81.5190,
 'Street placement in Akron requires a Right-of-Way / Obstruction permit through the City of Akron Public Service Department. Private driveway placement typically does not require a city permit.',
 'Akron and Summit County dumpster rentals generally run $300–$540 for 10–20 yard containers and $425–$685 for 30–40 yard boxes with 7–10 days and 2–3 tons included.',
 'Confirm winter snow-ban rules before street drops and ask for lumber protection under steel rollers on sloped or weathered residential concrete driveways.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-chattanooga', 'Chattanooga', 'TN', 'chattanooga', 'tn', 35.0456, -85.3097,
 'Placing a container in a Chattanooga street or right-of-way requires a Temporary Use / Right-of-Way permit from the City of Chattanooga Department of Public Works. Driveway placement on private property does not require a city permit.',
 'Chattanooga roll-off dumpster rentals typically cost $300–$550 for 10–20 yard residential containers and $450–$725 for 30–40 yard boxes, including 7–10 days and 2–4 tons.',
 'Steep ridge driveways on Lookout Mountain, Signal Mountain, and Missionary Ridge can challenge full-size roll-off trucks — share grade and turning-radius notes when requesting quotes.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-fort-wayne', 'Fort Wayne', 'IN', 'fort-wayne', 'in', 41.0793, -85.1394,
 'Street placement in Fort Wayne requires a Right-of-Way / Barricade permit from the City of Fort Wayne Right-of-Way Department. Private driveway placement requires no city permit.',
 'Fort Wayne dumpster rentals commonly cost $295–$525 for 10–20 yard residential roll-offs and $425–$675 for 30–40 yard boxes with 7–14 days and 2–4 tons included.',
 'Allen County landfills restrict tires, electronics, and appliances with Freon; confirm included tonnage and ask for driveway planks during wet spring thaw periods.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-worcester', 'Worcester', 'MA', 'worcester', 'ma', 42.2626, -71.8023,
 'Placing a roll-off container on a Worcester street requires a Street Obstruction / Dumpster permit from the Worcester Department of Public Works & Parks (DPW). Private driveway placement usually needs no street permit.',
 'Worcester and Central Massachusetts dumpster rentals typically run $425–$675 for 10–20 yard containers and $625–$900 for 30-yard boxes due to high New England transfer-station tipping fees.',
 'Massachusetts statewide waste bans strictly prohibit mattresses, box springs, textiles, TVs, and yard waste in standard mixed roll-offs. Narrow triple-decker driveways often require compact 10- or 15-yard boxes.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-fort-worth', 'Fort Worth', 'TX', 'fort-worth', 'tx', 32.7555, -97.3308,
 'Street placement in Fort Worth requires a Right-of-Way / Temporary Traffic Control permit from the City of Fort Worth Transportation & Public Works Department. Private driveway drops require no city permit.',
 'Fort Worth and Tarrant County roll-off rentals typically run $325–$590 for 10–20 yard residential containers and $475–$775 for 30–40 yard construction boxes (7–14 days, 2–4 tons included).',
 'North Texas hailstorms cause rapid spikes in 20- and 30-yard roofing dumpster demand; confirm exact shingle tonnage limits and suburban HOA rules in Keller, Arlington, and Southlake.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-fresno', 'Fresno', 'CA', 'fresno', 'ca', 36.7378, -119.7871,
 'Street placement in Fresno requires a Street Use / Encroachment permit from the City of Fresno Public Works Department. Private driveway placement needs no street permit.',
 'Fresno roll-off dumpster rentals typically cost $350–$625 for 10–20 yard containers and $500–$825 for 30–40 yard boxes — generally lower than coastal California metros while still subject to state diversion rules.',
 'California landfill bans apply to mattresses, electronics, green waste, and hazardous items. Schedule morning deliveries during extreme Central Valley summer heat to protect asphalt surfaces.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-long-island', 'Long Island', 'NY', 'long-island', 'ny', 40.7891, -73.1350,
 'Street placement across Nassau and Suffolk counties is regulated by individual towns and incorporated villages (such as Hempstead, Oyster Bay, Huntington, and Brookhaven), almost always requiring a local highway/street permit. Private driveway placement avoids town road permits.',
 'Long Island dumpster rentals typically run $475–$825 for 10–20 yard containers and $675–$1,050+ for 30–40 yard roll-offs due to high regional disposal and bridge/haul costs.',
 'Many incorporated Long Island villages enforce strict driveway placement limits, daytime delivery hours, and e-waste bans — confirm your exact town/village rules and included tonnage before booking.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-greensboro', 'Greensboro', 'NC', 'greensboro', 'nc', 36.0726, -79.7920,
 'Placing a container on a public street in Greensboro requires a Right-of-Way / Obstruction permit from the City of Greensboro Engineering & Inspections / Transportation Department. Private driveway placement does not require a city permit.',
 'Greensboro and Piedmont Triad roll-off rentals typically cost $300–$550 for 10–20 yard residential containers and $450–$725 for 30–40 yard boxes with 7–14 days and 2–4 tons included.',
 'North Carolina prohibits yard waste, aluminum cans, tires, and TVs/computers from municipal landfills; keep green waste and electronics separated to avoid Guilford County contamination fees.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-lexington', 'Lexington', 'KY', 'lexington', 'ky', 38.0406, -84.5037,
 'Street or right-of-way placement in Lexington requires an Encroachment / Obstruction permit from Lexington-Fayette Urban County Government (LFUCG) Division of Engineering. Private driveway drops require no permit.',
 'Lexington dumpster rentals typically run $300–$550 for 10–20 yard residential boxes and $450–$725 for 30–40 yard construction containers with 7–10 days and 2–4 tons included.',
 'Historic downtown neighborhoods and narrow horse-farm lanes can have tight turning clearances; share gate width and overhead tree height when scheduling delivery.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-albany-ny', 'Albany', 'NY', 'albany', 'ny', 42.6526, -73.7562,
 'Street placement in Albany requires a Street Obstruction / Roll-Off Container permit from the City of Albany Department of General Services (DGS). Private driveway placement does not require a city permit.',
 'Albany and Capital Region dumpster rentals typically cost $375–$625 for 10–20 yard containers and $525–$825 for 30-yard boxes, including 7–10 days and 2–3 tons.',
 'Narrow urban brownstone blocks and winter snow-emergency bans restrict curb placement; confirm street width and NY electronics disposal rules before loading.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-fort-lauderdale', 'Fort Lauderdale', 'FL', 'fort-lauderdale', 'fl', 26.1224, -80.1373,
 'Placing a dumpster on a Fort Lauderdale public street or swale requires a Right-of-Way / Maintenance of Traffic (MOT) permit through the City of Fort Lauderdale Development Services Department, and Broward County cities enforce franchised-hauler rules. Private property placement is much simpler.',
 'Fort Lauderdale and Broward County roll-off rentals typically run $375–$675 for 10–20 yard containers and $525–$875 for 30–40 yard boxes. High-demand coastal remodels and storm-season cleanups make comparing upfront tonnage caps critical.',
 'Check paver driveway protection (rubber-wheel trailers or plywood boards), narrow coastal canal-street turning clearance, and hurricane-watch pickup policies before scheduling.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-sarasota', 'Sarasota', 'FL', 'sarasota', 'fl', 27.3364, -82.5307,
 'Street placement in Sarasota requires a Right-of-Way Use permit through the City of Sarasota or Sarasota County Public Works. Private driveway drops typically need no municipal permit, though gated community HOAs frequently require advance approval.',
 'Sarasota dumpster rentals commonly cost $340–$625 for 10–20 yard residential containers and $475–$800 for 30-yard boxes (7–10 days, 2–4 tons included). Post-hurricane cleanup waves can tighten availability quickly.',
 'Decorative brick pavers and soft sandy yards are common across Sarasota and Siesta Key — always request driveway boards or a rubber-wheel trailer and avoid placing boxes near septic systems.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-savannah', 'Savannah', 'GA', 'savannah', 'ga', 32.0809, -81.0912,
 'Placing a container on a public street, lane, or Historic District curb in Savannah requires a Right-of-Way / Encroachment permit from the City of Savannah Traffic Engineering Department. Private off-street placement avoids city street permits.',
 'Savannah and Chatham County roll-off rentals typically run $325–$590 for 10–20 yard containers and $475–$775 for 30–40 yard boxes with 7–14 days and 2–4 tons included.',
 'Live oak canopies, narrow Historic District lanes, and brick alleys restrict tall roll-off trucks — measure vertical branch clearance and consider compact 10- to 15-yard containers downtown.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-greenville-sc', 'Greenville', 'SC', 'greenville', 'sc', 34.8526, -82.3940,
 'Street or right-of-way placement in Greenville requires an Encroachment / Temporary Street Closure permit from the City of Greenville Engineering Department. Private driveway placement needs no city permit.',
 'Greenville and Upstate SC dumpster rentals typically run $310–$560 for 10–20 yard residential roll-offs and $450–$725 for 30–40 yard construction boxes (7–14 days, 2–4 tons included).',
 'South Carolina bans yard waste, tires, appliances, and electronics from municipal landfills — keep brush and e-waste separate from mixed household/remodel loads.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-st-petersburg', 'St. Petersburg', 'FL', 'st-petersburg', 'fl', 27.7676, -82.6403,
 'Placing a dumpster on a St. Petersburg street or alley right-of-way requires a Right-of-Way permit through the City of St. Petersburg Engineering & Capital Improvements Department. Private driveway placement does not require a city permit.',
 'St. Petersburg and Pinellas County roll-off rentals generally run $340–$620 for 10–20 yard containers and $475–$790 for 30–40 yard boxes with 7–10 days and 2–4 tons included.',
 'Older bungalow neighborhoods (Old Northeast, Kenwood) have narrow alleys, brick streets, and low oak canopies — confirm compact 10–15 yard driveway access and protective boards before drop-off.',
 0);

INSERT OR IGNORE INTO cities (id, name, state, slug, state_slug, lat, lng, local_permit_summary, typical_pricing_notes, special_rules, is_priority) VALUES
('city-green-bay', 'Green Bay', 'WI', 'green-bay', 'wi', 44.5133, -88.0133,
 'Street placement in Green Bay requires a Street Obstruction / Right-of-Way permit from the City of Green Bay Department of Public Works. Private driveway placement does not require a municipal permit.',
 'Green Bay and Brown County roll-off rentals typically cost $325–$575 for 10–20 yard residential boxes and $450–$725 for 30-yard containers with 7–14 days and 2–4 tons included.',
 'Wisconsin strictly bans electronics, yard waste, tires, and major appliances from landfills, and winter snow-emergency bans restrict street placement from November through April.',
 0);
