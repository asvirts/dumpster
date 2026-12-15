# Prioritized Operator Unlock & City Expansion Queue (Dec 2026)

Generated from Google Ads Keyword Planner exact US monthly search volumes, avg CPCs, YoY growth, and Google Trends state demand reconciled against `findadumpster.net`'s city database.

Why this matters: [dumpster-rental.$state.$city.tsx](../../src/routes/_public/dumpster-rental.$state.$city.tsx) marks cities with `0` verified operators as `noindex` and omits them from `/sitemap.xml`. Verifying and publishing 2–4 real local operators per city unlocks immediate organic landing pages.

---

## Wave 1: Fastest Traffic Win — Unlock Already-Built `noindex` DB Cities (20,390+/mo locked)

These cities already exist in D1 (`seed/add-all-states.sql`), so verifying operators and linking them via `/admin/import` or `/admin/operators/new` flips them straight into Google's index.

| Priority | City | Monthly Vol | Comp | Avg CPC | YoY | Pending Candidates Already in `operators-pending-nationwide.csv` |
|---:|---|---:|---:|---:|---:|---|
| 1 | **Omaha, NE** | 2,400 | 57 | $6.76 | +84.6% | ASAP Containers (`402-598-4400`), Gill Hauling (`402-404-3035`) |
| 2 | **Grand Rapids, MI** | 1,600 | 40 | $7.08 | +81.8% | Research 2–3 West MI haulers (current MI candidate is Detroit-based) |
| 3 | **St. Louis, MO** | 1,300 | 46 | $11.22 | +60.0% | Research 2–3 STL haulers (current MO candidates are KC-based) |
| 4 | **Cleveland, OH** | 1,300 | 55 | $8.53 | 0% | Research 2–3 NE Ohio haulers (OH is #3 state in US Trends) |
| 5 | **Pittsburgh, PA** | 1,300 | 51 | $7.10 | +47.7% | Research 2–3 Western PA haulers |
| 6 | **Wichita, KS** | 1,000 | 62 | $11.07 | 0% | Wichita Junk Hauling Dumpsters (`316-258-8148`) + 1–2 more |
| 7 | **Buffalo, NY** | 1,000 | 63 | $6.19 | +83.3% | Research 2–3 WNY haulers (NY is #1 state in US Trends) |
| 8 | **Milwaukee, WI** | 880 | 69 | $7.92 | +22.2% | Emerys Disposal (`414-469-9714`), Wisconsin Disposal (`800-898-6580`) |
| 9 | **Des Moines, IA** | 880 | 87 | $9.66 | -41.0% | Dumpster King LLC (`515-988-2454`), Atomic Roll-Off (`515-402-1081`) |
| 10 | **Salt Lake City, UT** | 720 | 48 | $12.34 | **+126.9%** | Atlas Disposal Utah (`801-534-4488`), Cousin Eddies (`801-896-4687`), Salt City Dumpsters |
| 11 | **Memphis, TN** | 720 | 52 | $10.95 | -54.6% | Research 2–3 Shelby County haulers |
| 12 | **Virginia Beach, VA** | 720 | 43 | $8.34 | +22.2% | Research 2–3 Hampton Roads haulers |
| 13 | **Albuquerque, NM** | 720 | 50 | $10.00 | -33.0% | Payless Rolloff (`505-295-4728`), Road Runner Waste (`505-867-9000`), Universal Waste |
| 14 | **Charleston, SC** | 590 | 42 | $14.55 | -61.0% | Charleston Dumpster Rental (`843-625-4227`) + 1–2 more (SC is #2 state in US Trends) |
| 15 | **Richmond, VA** | 590 | 56 | $13.27 | -33.0% | Richmond Rolloff Rental (`804-294-9673`) + 1–2 more |
| 16 | **Columbia, SC** | 590 | 61 | $7.81 | -33.3% | Research 2–3 Midlands SC haulers |
| 17 | **Madison, WI** | 590 | 46 | $7.57 | -18.6% | Research 2–3 Dane County haulers |
| 18 | **Little Rock, AR** | 480 | 65 | $19.90 | -55.6% | AR Portable Toilets (`501-406-0456`), DDD Dumpster Rental (`501-642-2419`) |
| 19 | **Boise, ID** | 480 | 54 | $12.80 | -45.8% | Treasure Valley Disposal (`208-994-0177`) + 1–2 more |
| 20 | **Spokane, WA** | 480 | 18 | $3.69 | +51.3% | Research 2–3 Eastern WA haulers |

---

## Wave 2: Deepen Already-Indexed High-CPC Metros to 4+ Verified Operators

Crossing `4` verified operators triggers the high-CTR `"X Local Haulers ($Y+)"` SERP title in `src/lib/seo.ts`.

| City | Monthly Vol | Comp | Avg CPC | YoY | Why Prioritize |
|---|---:|---:|---:|---:|---|
| **Miami, FL** | 1,600 | **16** | **$36.95** | +84.6% | Highest CPC-to-competition ratio in the US; currently 2 seeded real ops |
| **Columbus, OH** | 2,900 | 46 | $12.29 | +81.3% | #1 city search volume nationwide; currently 3 seeded real ops |
| **Nashville, TN** | 1,300 | 33 | $14.81 | +90.0% | Fast-growing, lower competition; currently 3 seeded real ops |
| **Denver, CO** | 1,600 | 35 | $13.66 | 0% | Low competition metro; currently 3 seeded real ops |
| **Phoenix, AZ** | 1,300 | 37 | $17.70 | +46.2% | High CPC + strong growth; currently 3 seeded real ops |

---

## Wave 3: 28 New High-Demand Expansion Cities (`seed/expand-high-demand-cities-2026-12.sql`)

Load city rows into D1 first (idempotent — safe to run anytime):

```bash
bunx wrangler d1 execute dumpsterlocal --remote --file=./seed/expand-high-demand-cities-2026-12.sql
```

Then verify and publish 2–4 local operators in priority order:

| Rank | City | State | Monthly Vol | Comp | Avg CPC | YoY |
|---:|---|---|---:|---:|---:|---:|
| 1 | **Cincinnati** | OH | 1,900 | 42 | $12.19 | +46.2% |
| 2 | **Colorado Springs** | CO | 1,300 | 36 | $11.35 | +30.0% |
| 3 | **Rochester** | NY | 1,000 | 59 | $11.78 | +49.2% |
| 4 | **Knoxville** | TN | 1,000 | 52 | $11.23 | -23.1% |
| 5 | **Sacramento** | CA | 880 | 37 | $10.23 | +69.5% |
| 6 | **San Diego** | CA | 880 | 49 | $9.65 | +22.2% |
| 7 | **Dayton** | OH | 880 | 83 | $12.30 | +22.9% |
| 8 | **Syracuse** | NY | 880 | 60 | $6.47 | +50.0% |
| 9 | **Toledo** | OH | 880 | 61 | $6.97 | 0% |
| 10 | **San Jose** | CA | 720 | 45 | $18.60 | +49.2% |
| 11 | **Worcester** | MA | 720 | 40 | $10.90 | +83.3% |
| 12 | **Tucson** | AZ | 720 | 55 | $9.87 | -12.0% |
| 13 | **Chattanooga** | TN | 720 | 39 | $9.72 | -32.3% |
| 14 | **Akron** | OH | 720 | 65 | $9.53 | +84.4% |
| 15 | **Fort Wayne** | IN | 720 | 72 | $8.23 | +84.4% |
| 16 | **El Paso** | TX | 720 | 35 | $7.88 | +22.2% |
| 17 | **Long Island** | NY | 590 | 45 | $15.58 | +84.6% |
| 18 | **Fort Worth** | TX | 590 | 44 | $15.29 | +84.6% |
| 19 | **Fresno** | CA | 590 | 48 | $14.46 | 0% |
| 20 | **Lexington** | KY | 590 | 44 | $13.15 | -18.6% |
| 21 | **Greensboro** | NC | 590 | 43 | $9.27 | -54.6% |
| 22 | **Fort Lauderdale** | FL | 480 | **21** | **$38.51** | 0% |
| 23 | **Sarasota** | FL | 480 | 52 | $15.53 | -18.7% |
| 24 | **Savannah** | GA | 480 | 32 | $15.39 | -45.5% |
| 25 | **Greenville** | SC | 480 | 47 | $13.34 | -55.7% |
| 26 | **Green Bay** | WI | 480 | 52 | $13.10 | +50.0% (+190% Trends) |
| 27 | **Albany** | NY | 480 | 70 | $10.08 | +21.9% |
| 28 | **St. Petersburg** | FL | 390 | 46 | $23.40 | +23.1% |
