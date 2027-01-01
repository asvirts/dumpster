import { describe, expect, test } from 'bun:test';
import {
  HOME_PAGE_DESCRIPTION,
  HOME_PAGE_TITLE,
  canonicalUrl,
  cityPageDescription,
  cityPageTitle,
  metaDescription,
  minPriceFromNotes,
  operatorPageDescription,
  operatorPageTitle,
  operatorPriceRange,
  organizationJsonLd,
  guidePageTitle,
  pageSeoHead,
  statePageTitle,
} from './seo';

describe('metaDescription', () => {
  test('returns short text unchanged, with whitespace collapsed', () => {
    expect(metaDescription('  Local   roll-off\noperator. ')).toBe('Local roll-off operator.');
  });

  test('cuts long text at a word boundary with an ellipsis', () => {
    const text = 'word '.repeat(40).trim();
    const out = metaDescription(text, 50);
    expect(out.length).toBeLessThanOrEqual(50);
    expect(out).toBe(`${'word '.repeat(10).trim()}…`);
    expect(metaDescription(text, 48)).toBe(`${'word '.repeat(9).trim()}…`);
  });

  test('drops trailing punctuation before the ellipsis', () => {
    expect(metaDescription('Dallas, Fort Worth, and many suburbs nearby', 21)).toBe('Dallas, Fort Worth…');
  });

  test('hard-cuts a single long word', () => {
    expect(metaDescription('a'.repeat(30), 10)).toBe(`${'a'.repeat(9)}…`);
  });
});

describe('canonicalUrl & pageSeoHead', () => {
  test('normalizes trailing slashes except root', () => {
    expect(canonicalUrl('/')).toBe('https://findadumpster.net/');
    expect(canonicalUrl('/dumpster-rental/il/chicago/')).toBe(
      'https://findadumpster.net/dumpster-rental/il/chicago',
    );
  });

  test('emits canonical and og:url for indexable pages', () => {
    const head = pageSeoHead({
      path: '/dumpster-rental/il/chicago',
      title: 'Chicago, IL Dumpster Rental',
      description: 'Compare local haulers in Chicago.',
    });
    expect(head.links).toEqual([
      { rel: 'canonical', href: 'https://findadumpster.net/dumpster-rental/il/chicago' },
    ]);
    expect(head.meta).toContainEqual({
      property: 'og:url',
      content: 'https://findadumpster.net/dumpster-rental/il/chicago',
    });
    expect(head.meta).toContainEqual({
      name: 'robots',
      content: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
    });
  });

  test('omits canonical and og:url on noindex pages and uses noindex, follow', () => {
    const head = pageSeoHead({
      path: '/search',
      title: 'Search | Find A Dumpster',
      description: 'Search operators.',
      noIndex: true,
    });
    expect(head.links).toEqual([]);
    expect(head.meta.find((m) => m.property === 'og:url')).toBeUndefined();
    expect(head.meta).toContainEqual({ name: 'robots', content: 'noindex, follow' });
  });

  test('sets article OG metadata and absolute image URL for guides', () => {
    const head = pageSeoHead({
      path: '/guides/how-much-do-dumpster-rentals-cost',
      title: 'Cost Guide',
      description: 'Typical costs.',
      ogType: 'article',
      ogImage: '/guides/cost.jpg',
      modifiedTime: '2026-08-09T00:00:00.000Z',
    });
    expect(head.meta).toContainEqual({ property: 'og:type', content: 'article' });
    expect(head.meta).toContainEqual({
      property: 'og:image',
      content: 'https://findadumpster.net/guides/cost.jpg',
    });
    expect(head.meta).toContainEqual({
      property: 'article:modified_time',
      content: '2026-08-09T00:00:00.000Z',
    });
  });
});

describe('operatorPriceRange & city/state SERP metadata', () => {
  test('computes published price range across operators while ignoring invalid entries', () => {
    expect(
      operatorPriceRange([
        { pricingMin: null, pricingMax: null },
        { pricingMin: 350, pricingMax: 600 },
        { pricingMin: 325, pricingMax: 680 },
        { pricingMin: 500, pricingMax: 400 }, // invalid
      ]),
    ).toEqual({ min: 325, max: 680 });

    expect(operatorPriceRange([{ pricingMin: null, pricingMax: null }])).toBeNull();
  });

  test('extracts starting price from city pricing notes', () => {
    expect(minPriceFromNotes('Common pricing $340–$620. Heavy materials separate.')).toBe(340);
    expect(minPriceFromNotes('Expect $1,050-$1,400 in dense urban zones.')).toBe(1050);
    expect(minPriceFromNotes('Typical residential roll-off pricing varies widely.')).toBeNull();
  });

  test('builds high-CTR city titles from operator count, published price, or pricing notes without misleading broker claims', () => {
    expect(cityPageTitle('Chicago', 'IL', { operatorCount: 8, minPrice: 325 })).toBe(
      'Chicago, IL Dumpster Rental: 8 Local Haulers ($325+)',
    );
    expect(cityPageTitle('Chicago', 'IL', { operatorCount: 4 })).toBe(
      'Chicago, IL Dumpster Rental — 4 Local Haulers',
    );
    // Count < 4 avoids advertising "2 Local Haulers" and still surfaces starting price from notes
    expect(
      cityPageTitle('Tampa', 'FL', {
        operatorCount: 2,
        minPrice: null,
        pricingNotes: 'Common pricing $340–$620.',
      }),
    ).toBe('Tampa, FL Dumpster Rental ($340+) — Local Haulers');
    expect(cityPageTitle('San Francisco', 'CA', { operatorCount: 1 })).toBe(
      'San Francisco, CA Dumpster Rental — Local Haulers & Prices',
    );
    expect(cityPageTitle('Tampa', 'FL', { operatorCount: 2, minPrice: 340 })).not.toMatch(
      /no brokers/i,
    );
  });

  test('builds concise city descriptions without mid-thought ellipsis truncation or broker promises', () => {
    const withOps = cityPageDescription({
      cityName: 'Chicago',
      state: 'IL',
      operatorCount: 8,
      priceRange: { min: 325, max: 680 },
      pricingNotes: 'Typical pricing varies widely by market.',
      hasSameDay: true,
    });
    expect(withOps).toContain('Compare 8 local Chicago, IL dumpster haulers ($325–$680)');
    expect(withOps).toContain('same-day delivery');
    expect(withOps).toContain('Direct phone & website');
    expect(withOps).not.toMatch(/broker|book direct/i);
    expect(withOps.length).toBeLessThanOrEqual(160);
    expect(withOps.endsWith('…')).toBe(false);

    const longCity = cityPageDescription({
      cityName: 'Oklahoma City',
      state: 'OK',
      operatorCount: 2,
      priceRange: { min: 375, max: 1085 },
      hasSameDay: true,
    });
    expect(longCity.length).toBeLessThanOrEqual(160);
    expect(longCity.endsWith('…')).toBe(false);
    expect(longCity).not.toMatch(/broker|book direct/i);

    const fallbackNotes = cityPageDescription({
      cityName: 'Houston',
      state: 'TX',
      operatorCount: 0,
      pricingNotes: 'Typical residential roll-off: $350–$650 for 10–20 yd.',
    });
    expect(fallbackNotes).toContain('($350–$650)');
    expect(fallbackNotes.length).toBeLessThanOrEqual(160);
  });

  test('builds concise operator titles and direct-contact descriptions', () => {
    const shortOp = operatorPageTitle({
      name: 'Reams Disposal',
      hqCity: 'Tulsa',
      hqState: 'OK',
      minPrice: 260,
    });
    expect(shortOp).toBe('Reams Disposal — Tulsa, OK Dumpster Rental ($260+)');
    expect(shortOp.length).toBeLessThanOrEqual(62);

    const longOp = operatorPageTitle({
      name: 'redbox+ Dumpsters of Greater Austin',
      hqCity: 'Austin',
      hqState: 'TX',
      minPrice: null,
    });
    expect(longOp).toBe('redbox+ Dumpsters of Greater Austin — Prices & Quotes');
    expect(longOp.length).toBeLessThanOrEqual(62);

    const desc = operatorPageDescription({
      name: 'Reams Disposal',
      hqCity: 'Tulsa',
      hqState: 'OK',
      pricingMin: 260,
      pricingMax: 475,
      sizes: [10, 15, 20, 30],
      otherOperatorCount: 4,
      sameDayCapable: true,
    });
    expect(desc).toContain('$260–$475');
    expect(desc).toContain('10–30 yd roll-offs');
    expect(desc).toContain('Direct phone, website');
    expect(desc).toContain('4 other Tulsa haulers');
    expect(desc.length).toBeLessThanOrEqual(160);
    expect(desc.endsWith('…')).toBe(false);
  });

  test('builds state titles with operator counts when >= 4 without No Brokers hook', () => {
    expect(statePageTitle('Texas', 'TX', 12)).toBe('Texas Dumpster Rental (TX) — 12 Local Haulers');
    expect(statePageTitle('Wyoming', 'WY', 2)).toBe(
      'Wyoming Dumpster Rental (WY) — Local Haulers & Prices',
    );
    expect(statePageTitle('Wyoming', 'WY', 2)).not.toMatch(/no brokers/i);
  });

  test('homepage SERP title and description target local & price queries honestly without truncation', () => {
    expect(HOME_PAGE_TITLE.length).toBeGreaterThanOrEqual(45);
    expect(HOME_PAGE_TITLE.length).toBeLessThanOrEqual(62);
    expect(HOME_PAGE_TITLE).toContain('Dumpster Rental Near Me');
    expect(HOME_PAGE_TITLE).toContain('$299');
    expect(HOME_PAGE_TITLE).toContain('2027');

    expect(HOME_PAGE_DESCRIPTION.length).toBeGreaterThanOrEqual(120);
    expect(HOME_PAGE_DESCRIPTION.length).toBeLessThanOrEqual(160);
    expect(HOME_PAGE_DESCRIPTION.endsWith('…')).toBe(false);
    expect(HOME_PAGE_DESCRIPTION.toLowerCase()).toContain('local dumpster rental companies');
    expect(HOME_PAGE_DESCRIPTION).toContain('$299');
    expect(HOME_PAGE_DESCRIPTION).toContain('direct hauler contacts');
    expect(HOME_PAGE_DESCRIPTION).not.toMatch(/\$0 broker|no brokers/i);
  });
});

describe('guidePageTitle', () => {
  test('keeps the site name on short titles and drops it from long ones', () => {
    expect(guidePageTitle({ title: 'Dumpster Permits' })).toBe('Dumpster Permits | Find A Dumpster');
    const long = 'Can You Put a Mattress in a Dumpster? Rules, Fees & State Bans';
    expect(guidePageTitle({ title: long })).toBe(long);
  });

  test('prefers seoTitle', () => {
    expect(guidePageTitle({ title: 'x'.repeat(70), seoTitle: 'Short' })).toBe(
      'Short | Find A Dumpster',
    );
  });
});

describe('organizationJsonLd', () => {
  test('links Virts.dev as parentOrganization', () => {
    const org = organizationJsonLd('https://findadumpster.net');
    expect(org.parentOrganization).toEqual({
      '@type': 'Organization',
      name: 'Virts.dev',
      url: 'https://virts.dev/',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '3033 NW 178th St Ste B #2024',
        addressLocality: 'Edmond',
        addressRegion: 'OK',
        postalCode: '73012',
        addressCountry: 'US',
      },
    });
  });
});
