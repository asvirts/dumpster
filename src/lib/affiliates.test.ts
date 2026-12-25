import { describe, expect, test } from 'bun:test';
import { buildFindADumpsterBadgeHtml } from '../components/VerifiedBadgeEmbed';
import {
  CHOICE_HOME_WARRANTY_CJ_ADVERTISER_ID,
  CHOICE_HOME_WARRANTY_HOMEPAGE_CJ_URL,
  CHOICE_HOME_WARRANTY_OFFERS,
  CHOICE_HOME_WARRANTY_PRIMARY_CJ_URL,
  GARVEE_PRODUCTS,
  GARVEE_PRODUCT_ORDER,
  PARTNER_CATALOG,
  buildPartnerGoPath,
  buildPartnerTargetUrl,
  buildSubId,
  getGarveeProductsForContext,
  getGuideMonetizationModules,
  getHomeWarrantyContextForGuide,
  getPartnerEnvStatus,
  isAffiliatePartnerId,
  isChoiceHomeWarrantyOfferId,
  isGarveeProductId,
  normalizePhoneHref,
  resolvePublicMonetization,
} from './affiliates';
import { PARTNER_QUOTE_PROJECT_PILLS } from './angi-links';

describe('affiliates', () => {
  test('validates partner ids against fixed allowlist', () => {
    expect(isAffiliatePartnerId('thumbtack')).toBe(true);
    expect(isAffiliatePartnerId('angi')).toBe(true);
    expect(isAffiliatePartnerId('bark')).toBe(true);
    expect(isAffiliatePartnerId('loadup')).toBe(true);
    expect(isAffiliatePartnerId('gotjunk')).toBe(true);
    expect(isAffiliatePartnerId('garvee')).toBe(true);
    expect(isAffiliatePartnerId('choice-home-warranty')).toBe(true);
    expect(isAffiliatePartnerId('unknown')).toBe(false);
    expect(isAffiliatePartnerId('__proto__')).toBe(false);
  });

  test('public labels and blurbs do not expose partner brand names', () => {
    const forbidden = /\b(angi|thumbtack|bark|loadup)\b|got[-\s]?junk/i;
    for (const partner of Object.values(PARTNER_CATALOG)) {
      expect(partner.publicTitle).not.toMatch(forbidden);
      expect(partner.ctaLabel).not.toMatch(forbidden);
      expect(partner.badge).not.toMatch(forbidden);
      expect(partner.blurb).not.toMatch(forbidden);
    }
  });

  test('falls back to thumbtack + angi + loadup when env is empty', () => {
    const res = resolvePublicMonetization({});
    expect(res.usingFallbackDefaults).toBe(true);
    expect(res.call).toBeNull();
    expect(res.dumpsterPartners.map((p) => p.id)).toEqual(['thumbtack', 'angi']);
    expect(res.dumpsterPartners.every((p) => !p.configured)).toBe(true);
    expect(res.junkPartners.map((p) => p.id)).toEqual(['loadup']);
    expect(res.junkPartners[0].configured).toBe(false);
  });

  test('zero-leakage: only shows configured partners once any dumpster partner is configured', () => {
    const res = resolvePublicMonetization({
      AFFILIATE_THUMBTACK_URL: 'https://impact.example/c/123/456',
    });
    expect(res.usingFallbackDefaults).toBe(false);
    expect(res.dumpsterPartners.map((p) => p.id)).toEqual(['thumbtack']);
    expect(res.dumpsterPartners[0].configured).toBe(true);
    expect(res.junkPartners).toEqual([]);
  });

  test('zero-leakage: only shows call CTA when only PAY_PER_CALL_PHONE is configured', () => {
    const res = resolvePublicMonetization({
      PAY_PER_CALL_PHONE: '(800) 555-1234',
      PAY_PER_CALL_PARTNER: 'servicedirect',
    });
    expect(res.usingFallbackDefaults).toBe(false);
    expect(res.call).toEqual({
      phone: '+18005551234',
      displayPhone: '(800) 555-1234',
      label: 'Call for Instant Quotes',
      hours: 'Local dumpster availability & fast pricing',
      partner: 'servicedirect',
    });
    expect(res.dumpsterPartners).toEqual([]);
    expect(res.junkPartners).toEqual([]);
  });

  test('includes configured junk partner alongside configured dumpster partner', () => {
    const res = resolvePublicMonetization({
      AFFILIATE_ANGI_URL: 'https://cj.example/click-1',
      AFFILIATE_GOTJUNK_URL: 'https://cj.example/click-2',
    });
    expect(res.usingFallbackDefaults).toBe(false);
    expect(res.dumpsterPartners.map((p) => p.id)).toEqual(['angi']);
    expect(res.junkPartners.map((p) => p.id)).toEqual(['gotjunk']);
  });

  test('interpolates template placeholders and appends subId param once', () => {
    const res = buildPartnerTargetUrl(
      'angi',
      {
        AFFILIATE_ANGI_URL: 'https://cj.example/click?city={city}&st={state}&sz={size}',
      },
      { src: 'city_hero', city: 'Fort Worth', state: 'TX', size: '20' },
    );
    expect(res.configured).toBe(true);
    expect(res.subId).toBe('city_hero_tx_fort-worth_20yd');
    const u = new URL(res.url);
    expect(u.searchParams.get('city')).toBe('Fort Worth');
    expect(u.searchParams.get('st')).toBe('TX');
    expect(u.searchParams.get('sz')).toBe('20');
    expect(u.searchParams.get('sid')).toBe('city_hero_tx_fort-worth_20yd');
  });

  test('places CJ sid before url= parameter on CJ deep links', () => {
    const res = buildPartnerTargetUrl(
      'angi',
      {
        AFFILIATE_ANGI_URL:
          'https://www.anrdoezrs.net/click-123-456?url=https%3A%2F%2Fwww.angi.com%2Fnearme%2Fdumpster-rental%2F',
      },
      { src: 'city', state: 'TX', city: 'Austin' },
    );
    expect(res.configured).toBe(true);
    expect(res.url).toContain('?sid=city_tx_austin&url=https%3A%2F%2Fwww.angi.com');
  });

  test('does not duplicate subId if {subid} placeholder or subIdParam already exists', () => {
    const withPlaceholder = buildPartnerTargetUrl(
      'thumbtack',
      {
        AFFILIATE_THUMBTACK_URL: 'https://impact.example/track?custom={subid}',
      },
      { src: 'search', state: 'FL', city: 'Miami' },
    );
    const u1 = new URL(withPlaceholder.url);
    expect(u1.searchParams.get('custom')).toBe('search_fl_miami');
    expect(u1.searchParams.has('subId1')).toBe(false);

    const withExistingParam = buildPartnerTargetUrl(
      'bark',
      {
        AFFILIATE_BARK_URL: 'https://awin.example/c?clickref=preset',
      },
      { src: 'guide', slug: 'size-guide' },
    );
    const u2 = new URL(withExistingParam.url);
    expect(u2.searchParams.get('clickref')).toBe('preset');
  });

  test('rejects unsafe or malformed affiliate URLs and falls back safely', () => {
    const jsScheme = buildPartnerTargetUrl('thumbtack', {
      AFFILIATE_THUMBTACK_URL: 'javascript:alert(1)',
    });
    expect(jsScheme.configured).toBe(false);
    expect(jsScheme.url).toBe('https://www.thumbtack.com/k/dumpster-rentals/near-me');

    const garbage = buildPartnerTargetUrl('angi', {
      AFFILIATE_ANGI_URL: 'not a valid url',
    });
    expect(garbage.configured).toBe(false);
    expect(garbage.url).toBe('https://www.angi.com/nearme/dumpster-rental/');
  });

  test('normalizes phone numbers cleanly', () => {
    expect(normalizePhoneHref('(512) 555-0199')).toEqual({
      tel: '+15125550199',
      display: '(512) 555-0199',
    });
    expect(normalizePhoneHref('1-800-555-0100')).toEqual({
      tel: '+18005550100',
      display: '(800) 555-0100',
    });
    expect(normalizePhoneHref('12345')).toBeNull();
    expect(normalizePhoneHref(undefined)).toBeNull();
  });

  test('buildSubId caps length at 64 chars and strips unsafe characters', () => {
    const id = buildSubId({
      src: 'Operator Card!',
      state: 'TX',
      city: 'Very Long City Name That Exceeds Normal Limits Around Here',
      size: '30',
    });
    expect(id.length).toBeLessThanOrEqual(64);
    expect(id).toMatch(/^[a-z0-9_-]+$/);
    expect(buildSubId({})).toBe('');
  });

  test('buildPartnerGoPath constructs clean /go URLs omitting empty fields', () => {
    expect(
      buildPartnerGoPath('thumbtack', {
        src: 'city',
        city: 'Austin',
        state: 'TX',
        size: '',
        from: '/dumpster-rental/tx/austin',
      }),
    ).toBe(
      '/go/thumbtack?src=city&city=Austin&state=TX&from=%2Fdumpster-rental%2Ftx%2Faustin',
    );
    expect(
      buildPartnerGoPath('angi', {
        src: 'service_pros',
        cat: 'roofing',
        slug: 'roofing-dumpster-rental',
      }),
    ).toBe('/go/angi?src=service_pros&cat=roofing&slug=roofing-dumpster-rental');
    expect(buildPartnerGoPath('angi')).toBe('/go/angi');
  });

  test('enables Angi junk-removal coverage and project cross-sell when only Angi is configured', () => {
    const res = resolvePublicMonetization({
      AFFILIATE_ANGI_URL: 'https://www.jdoqocy.com/click-101952308-17142837',
    });
    expect(res.usingFallbackDefaults).toBe(false);
    expect(res.projectCrossSellEnabled).toBe(true);
    expect(res.dumpsterPartners.map((p) => p.id)).toEqual(['angi']);
    expect(res.junkPartners).toHaveLength(1);
    expect(res.junkPartners[0].id).toBe('angi');
    expect(res.junkPartners[0].configured).toBe(true);
    expect(res.junkPartners[0].ctaLabel).not.toMatch(/angi/i);
  });

  test('disables projectCrossSellEnabled when Angi is not configured', () => {
    expect(resolvePublicMonetization({}).projectCrossSellEnabled).toBe(false);
    expect(
      resolvePublicMonetization({
        AFFILIATE_THUMBTACK_URL: 'https://impact.example/c/123/456',
      }).projectCrossSellEnabled,
    ).toBe(false);
  });

  test('routes Angi category links to verified CJ click URLs with category in sid', () => {
    const env = {
      AFFILIATE_ANGI_URL: 'https://www.jdoqocy.com/click-101952308-17142837',
    };

    const primary = buildPartnerTargetUrl('angi', env, {
      src: 'city',
      state: 'TX',
      city: 'Austin',
    });
    expect(primary.configured).toBe(true);
    expect(primary.category).toBe('waste');
    expect(primary.linkId).toBe('17142837');
    expect(primary.url).toBe(
      'https://www.jdoqocy.com/click-101952308-17142837?sid=city_tx_austin',
    );

    const roofing = buildPartnerTargetUrl('angi', env, {
      src: 'service_pros',
      cat: 'roofing',
      slug: 'roofing-dumpster-rental',
    });
    expect(roofing.configured).toBe(true);
    expect(roofing.category).toBe('roofing');
    expect(roofing.linkId).toBe('17142826');
    expect(roofing.url).toBe(
      'https://www.anrdoezrs.net/click-101952308-17142826?sid=service_pros_roofing_roofing-dumpster-rental',
    );

    // Invalid category safely falls back to primary Waste Material Removal URL
    const unknownCat = buildPartnerTargetUrl('angi', env, {
      src: 'city_pros',
      cat: 'not-a-category',
      state: 'TX',
      city: 'Dallas',
    });
    expect(unknownCat.configured).toBe(true);
    expect(unknownCat.category).toBe('waste');
    expect(unknownCat.url).toBe(
      'https://www.jdoqocy.com/click-101952308-17142837?sid=city_pros_tx_dallas',
    );

    // Unconfigured Angi never emits CJ category URLs (zero-leakage)
    const unconfiguredCat = buildPartnerTargetUrl('angi', {}, { cat: 'roofing' });
    expect(unconfiguredCat.configured).toBe(false);
    expect(unconfiguredCat.url).toBe('https://www.angi.com/nearme/dumpster-rental/');
  });

  test('getPartnerEnvStatus lists all 7 partners accurately', () => {
    const rows = getPartnerEnvStatus({
      AFFILIATE_ANGI_URL: 'https://cj.example/123',
      AFFILIATE_GARVEE_URL: 'https://www.kqzyfj.com/click-101952308-17010228',
      AFFILIATE_CHOICE_HOME_WARRANTY_URL: CHOICE_HOME_WARRANTY_PRIMARY_CJ_URL,
      AFFILIATE_LOADUP_URL: 'javascript:bad()',
    });
    expect(rows).toHaveLength(7);
    expect(rows.find((r) => r.id === 'angi')?.configured).toBe(true);
    expect(rows.find((r) => r.id === 'garvee')?.configured).toBe(true);
    expect(rows.find((r) => r.id === 'choice-home-warranty')?.configured).toBe(true);
    expect(rows.find((r) => r.id === 'loadup')?.configured).toBe(false);
    expect(rows.find((r) => r.id === 'thumbtack')?.configured).toBe(false);
  });

  test('routes GARVEE product feed and evergreen CJ deep links with sid before url= and env override', () => {
    expect(isAffiliatePartnerId('garvee')).toBe(true);

    const env = {
      AFFILIATE_GARVEE_URL: 'https://www.kqzyfj.com/click-101952308-17010228',
    };
    const pub = resolvePublicMonetization(env);
    expect(pub.gearCrossSellEnabled).toBe(true);
    expect(resolvePublicMonetization({}).gearCrossSellEnabled).toBe(false);

    const evergreen = buildPartnerTargetUrl('garvee', env, {
      src: 'size_gear',
      size: '10',
    });
    expect(evergreen.configured).toBe(true);
    expect(evergreen.linkId).toBe('17010228');
    expect(evergreen.url).toBe(
      'https://www.kqzyfj.com/click-101952308-17010228?sid=size_gear_10yd',
    );

    const steelCart = buildPartnerTargetUrl('garvee', env, {
      src: 'guide_gear',
      cat: 'garden-dump-cart',
      slug: 'can-you-put-yard-waste-in-a-dumpster',
    });
    expect(steelCart.configured).toBe(true);
    expect(steelCart.category).toBe('garden-dump-cart');
    expect(steelCart.linkId).toBe('17043079');
    expect(steelCart.url).toContain(
      'https://www.jdoqocy.com/click-101952308-17043079?sid=guide_gear_garden-dump-cart',
    );
    expect(steelCart.url).toContain(
      '&url=https%3A%2F%2Fwww.garvee.com%2Fproducts%2Fgarvee-garden-dump-cart-1200-lb-pho-34sgizlu',
    );

    const polyCart = buildPartnerTargetUrl('garvee', env, {
      src: 'size_gear',
      cat: 'poly-dump-cart',
      size: '15',
    });
    expect(polyCart.configured).toBe(true);
    expect(polyCart.category).toBe('poly-dump-cart');
    expect(polyCart.linkId).toBe('17043079');
    expect(polyCart.url).toContain(
      '&url=https%3A%2F%2Fwww.garvee.com%2Fproducts%2Fgarvee-poly-dump-cart-heavy-duty-pho-34sgxj2p',
    );

    const expectedProducts = [
      {
        id: 'garden-dump-cart',
        target: 'https://www.garvee.com/products/garvee-garden-dump-cart-1200-lb-pho-34sgizlu',
        price: '$152.99',
      },
      {
        id: 'poly-dump-cart',
        target: 'https://www.garvee.com/products/garvee-poly-dump-cart-heavy-duty-pho-34sgxj2p',
        price: '$175.99',
      },
      {
        id: 'demolition-jackhammer',
        target: 'https://www.garvee.com/products/2200w-demolition-jack-hammer-pho-0zv51egp',
        price: '$202.99',
      },
      {
        id: 'tow-dump-trailer',
        target: 'https://www.garvee.com/products/garvee-atv-utv-trailer-tow-behind-ppg-344l1l5u',
        price: '$330.99',
      },
      {
        id: 'dump-truck-tarp',
        target: 'https://www.garvee.com/products/garvee-dump-truck-tarp-7-5x18-pth-33gqa7mx',
        price: '$87.99',
      },
      {
        id: 'stair-hand-truck',
        target: 'https://www.garvee.com/products/stair-climbing-cart-pis-00weep4f',
        price: '$76.99',
      },
    ] as const;

    expect(Object.keys(GARVEE_PRODUCTS)).toHaveLength(6);
    expect(GARVEE_PRODUCT_ORDER).toHaveLength(6);
    expect(new Set(GARVEE_PRODUCT_ORDER).size).toBe(6);

    for (const item of expectedProducts) {
      expect(isGarveeProductId(item.id)).toBe(true);
      expect(GARVEE_PRODUCTS[item.id].price).toBe(item.price);
      expect(GARVEE_PRODUCTS[item.id].cjLinkId).toBe('17043079');

      const res = buildPartnerTargetUrl('garvee', env, {
        src: 'city_gear',
        cat: item.id,
        state: 'TX',
        city: 'Austin',
      });
      expect(res.configured).toBe(true);
      expect(res.category).toBe(item.id);
      expect(res.linkId).toBe('17043079');
      expect(res.url).toBe(
        `https://www.jdoqocy.com/click-101952308-17043079?sid=${encodeURIComponent(res.subId)}&url=${encodeURIComponent(item.target)}`,
      );
      expect(res.url.indexOf('sid=')).toBeLessThan(res.url.indexOf('&url='));
    }

    expect(isGarveeProductId('unknown-cart')).toBe(false);
    expect(isGarveeProductId('__proto__')).toBe(false);
    expect(isGarveeProductId(undefined)).toBe(false);

    // Evergreen default still resolves to live CJ PID 101952308 when env var is unset
    const fallbackEvergreen = buildPartnerTargetUrl('garvee', {}, { src: 'guide_gear' });
    expect(fallbackEvergreen.configured).toBe(false);
    expect(fallbackEvergreen.url).toBe(
      'https://www.kqzyfj.com/click-101952308-17010228?sid=guide_gear',
    );
  });

  test('selects context-matched GARVEE products by project, debris, or page hint', () => {
    const heavyExpected = ['demolition-jackhammer', 'dump-truck-tarp', 'tow-dump-trailer'];
    expect(getGarveeProductsForContext('construction-dumpster-rental').map((p) => p.id)).toEqual(
      heavyExpected,
    );
    expect(getGarveeProductsForContext('demolition-dumpster-rental').map((p) => p.id)).toEqual(
      heavyExpected,
    );
    expect(getGarveeProductsForContext('concrete-dumpster-rental').map((p) => p.id)).toEqual(
      heavyExpected,
    );
    expect(getGarveeProductsForContext('heavy debris').map((p) => p.id)).toEqual(heavyExpected);

    const cleanoutExpected = ['stair-hand-truck', 'poly-dump-cart', 'dump-truck-tarp'];
    expect(getGarveeProductsForContext('residential-dumpster-rental').map((p) => p.id)).toEqual(
      cleanoutExpected,
    );
    expect(getGarveeProductsForContext('estate cleanout').map((p) => p.id)).toEqual(
      cleanoutExpected,
    );
    expect(getGarveeProductsForContext('garage-cleanout').map((p) => p.id)).toEqual(
      cleanoutExpected,
    );
    expect(getGarveeProductsForContext('basement').map((p) => p.id)).toEqual(cleanoutExpected);
    expect(getGarveeProductsForContext('dumpster-rental-vs-junk-removal').map((p) => p.id)).toEqual(
      cleanoutExpected,
    );

    const yardExpected = ['tow-dump-trailer', 'poly-dump-cart', 'garden-dump-cart'];
    expect(getGarveeProductsForContext('yard').map((p) => p.id)).toEqual(yardExpected);
    expect(getGarveeProductsForContext('backyard cleanup').map((p) => p.id)).toEqual(yardExpected);
    expect(getGarveeProductsForContext('yard-waste-dumpster-rental').map((p) => p.id)).toEqual(
      yardExpected,
    );
    expect(
      getGarveeProductsForContext('can-you-put-yard-waste-in-a-dumpster').map((p) => p.id),
    ).toEqual(yardExpected);
    expect(getGarveeProductsForContext('brush & dirt').map((p) => p.id)).toEqual(yardExpected);
    expect(getGarveeProductsForContext('land-clearing').map((p) => p.id)).toEqual(yardExpected);

    const defaultExpected = ['tow-dump-trailer', 'dump-truck-tarp', 'poly-dump-cart'];
    expect(getGarveeProductsForContext().map((p) => p.id)).toEqual(defaultExpected);
    expect(getGarveeProductsForContext('10-yard').map((p) => p.id)).toEqual(defaultExpected);
    expect(getGarveeProductsForContext('20-yard').map((p) => p.id)).toEqual(defaultExpected);
    expect(getGarveeProductsForContext('40-yard').map((p) => p.id)).toEqual(defaultExpected);
    expect(getGarveeProductsForContext('portland').map((p) => p.id)).toEqual(defaultExpected);
    expect(getGarveeProductsForContext('cleveland').map((p) => p.id)).toEqual(defaultExpected);

    expect(getGarveeProductsForContext('concrete', 2).map((p) => p.id)).toEqual([
      'demolition-jackhammer',
      'dump-truck-tarp',
    ]);
    expect(getGarveeProductsForContext('concrete', 6)).toHaveLength(6);
    expect(new Set(getGarveeProductsForContext('concrete', 6).map((p) => p.id)).size).toBe(6);
    expect(getGarveeProductsForContext('concrete', 0)).toEqual([]);
  });

  test('routes PartnerQuoteBox project quick-switcher pills to verified Angi CJ category URLs', () => {
    const env = {
      AFFILIATE_ANGI_URL: 'https://www.jdoqocy.com/click-101952308-17142837',
    };
    for (const pill of PARTNER_QUOTE_PROJECT_PILLS) {
      const goPath = buildPartnerGoPath('angi', {
        src: 'city_pill',
        cat: pill.cat,
        city: 'Houston',
        state: 'TX',
      });
      expect(goPath).toBe(`/go/angi?src=city_pill&cat=${pill.cat}&city=Houston&state=TX`);

      const target = buildPartnerTargetUrl('angi', env, {
        src: 'city_pill',
        cat: pill.cat,
        city: 'Houston',
        state: 'TX',
      });
      expect(target.configured).toBe(true);
      expect(target.category).toBe(pill.cat);
      expect(target.url).toContain(`sid=city_pill_${pill.cat}_tx_houston`);
    }
  });

  test('resolves tree-service alias to Angi Tree Service CJ link 17407955', () => {
    const res = buildPartnerTargetUrl(
      'angi',
      { AFFILIATE_ANGI_URL: 'https://www.jdoqocy.com/click-101952308-17142837' },
      { src: 'guide_pros', cat: 'tree-service', slug: 'yard-waste' },
    );
    expect(res.configured).toBe(true);
    expect(res.category).toBe('tree');
    expect(res.linkId).toBe('17407955');
    expect(res.url).toBe(
      'https://www.jdoqocy.com/click-101952308-17407955?sid=guide_pros_tree_yard-waste',
    );
  });

  test('routes Choice Home Warranty primary and secondary CJ links with sid tracking and guide context', () => {
    expect(CHOICE_HOME_WARRANTY_CJ_ADVERTISER_ID).toBe('4593144');
    expect(isChoiceHomeWarrantyOfferId('avoid-repairs')).toBe(true);
    expect(isChoiceHomeWarrantyOfferId('homepage')).toBe(true);
    expect(isChoiceHomeWarrantyOfferId('unknown')).toBe(false);
    expect(CHOICE_HOME_WARRANTY_OFFERS['avoid-repairs'].cjLinkId).toBe('12343503');
    expect(CHOICE_HOME_WARRANTY_OFFERS.homepage.cjLinkId).toBe('12337172');

    const env = {
      AFFILIATE_CHOICE_HOME_WARRANTY_URL: CHOICE_HOME_WARRANTY_PRIMARY_CJ_URL,
    };
    const pub = resolvePublicMonetization(env);
    expect(pub.warrantyCrossSellEnabled).toBe(true);
    // Configuring only a warranty cross-sell does not suppress dumpster quote boxes
    expect(pub.usingFallbackDefaults).toBe(true);
    expect(resolvePublicMonetization({}).warrantyCrossSellEnabled).toBe(false);

    const primary = buildPartnerTargetUrl('choice-home-warranty', env, {
      src: 'guide_warranty',
      slug: 'kitchen-remodel-dumpster-size',
    });
    expect(primary.configured).toBe(true);
    expect(primary.category).toBe('avoid-repairs');
    expect(primary.linkId).toBe('12343503');
    expect(primary.url).toBe(
      `${CHOICE_HOME_WARRANTY_PRIMARY_CJ_URL}?sid=guide_warranty_kitchen-remodel-dumpster-size`,
    );

    const secondary = buildPartnerTargetUrl('choice-home-warranty', env, {
      src: 'guide_warranty',
      cat: 'homepage',
      slug: 'estate-cleanout-dumpster-vs-junk-removal',
    });
    expect(secondary.configured).toBe(true);
    expect(secondary.category).toBe('homepage');
    expect(secondary.linkId).toBe('12337172');
    expect(secondary.url).toBe(
      `${CHOICE_HOME_WARRANTY_HOMEPAGE_CJ_URL}?sid=guide_warranty_homepage_estate-cleanout-dumpster-vs-junk-removal`,
    );

    // Unconfigured fallback retains CJ tracking while reporting configured: false
    const fallback = buildPartnerTargetUrl('choice-home-warranty', {}, {
      src: 'guide_warranty',
      slug: 'kitchen-remodel-dumpster-size',
    });
    expect(fallback.configured).toBe(false);
    expect(fallback.linkId).toBe('12343503');
    expect(fallback.url).toContain('sid=guide_warranty_kitchen-remodel-dumpster-size');

    // Surfaces strictly on high-relevance homeowner remodel/cleanout guides
    expect(getHomeWarrantyContextForGuide('kitchen-remodel-dumpster-size')).not.toBeNull();
    expect(
      getHomeWarrantyContextForGuide('estate-cleanout-dumpster-vs-junk-removal'),
    ).not.toBeNull();
    expect(getHomeWarrantyContextForGuide('roof-tear-off-dumpster-size')).not.toBeNull();
    expect(getHomeWarrantyContextForGuide('dumpster-size-guide')).toBeNull();
    expect(
      getHomeWarrantyContextForGuide('concrete-driveway-removal-dumpster-guide'),
    ).toBeNull();
    expect(getHomeWarrantyContextForGuide('deck-demolition-dumpster-cost')).toBeNull();
    expect(getHomeWarrantyContextForGuide('can-you-put-tires-in-a-dumpster')).toBeNull();
    expect(getHomeWarrantyContextForGuide('dumpster-permits-overview')).toBeNull();
  });

  test('caps guide monetization density at 1–3 contextually relevant modules across all guides', () => {
    const sampleSlugs = [
      'kitchen-remodel-dumpster-size',
      'estate-cleanout-dumpster-vs-junk-removal',
      'roof-tear-off-dumpster-size',
      'concrete-driveway-removal-dumpster-guide',
      'deck-demolition-dumpster-cost',
      'dumpster-size-guide',
      'how-much-do-dumpster-rentals-cost',
      'dumpster-rental-vs-junk-removal',
      'bagster-vs-dumpster-rental',
      'dumpster-trailer-vs-roll-off',
      'can-you-put-a-mattress-in-a-dumpster',
      'can-you-put-tires-in-a-dumpster',
      'can-you-put-yard-waste-in-a-dumpster',
      'dumpster-permits-overview',
    ];

    for (const slug of sampleSlugs) {
      const m = getGuideMonetizationModules(slug);
      const count = [
        m.partnerQuotes,
        m.junkRemoval,
        m.projectPros,
        m.homeWarranty,
        m.diyGear,
      ].filter(Boolean).length;
      expect(count).toBeGreaterThanOrEqual(1);
      expect(count).toBeLessThanOrEqual(3);
    }

    // Specific contextual checks
    expect(getGuideMonetizationModules('dumpster-size-guide').homeWarranty).toBe(false);
    expect(getGuideMonetizationModules('concrete-driveway-removal-dumpster-guide').homeWarranty).toBe(
      false,
    );
    expect(getGuideMonetizationModules('kitchen-remodel-dumpster-size').homeWarranty).toBe(true);
    expect(
      getGuideMonetizationModules('estate-cleanout-dumpster-vs-junk-removal').homeWarranty,
    ).toBe(true);
    expect(getGuideMonetizationModules('roof-tear-off-dumpster-size').homeWarranty).toBe(true);
  });

  test('matches the 5 new project guides to context-relevant GARVEE hauling & demo gear', () => {
    expect(
      getGarveeProductsForContext('concrete-driveway-removal-dumpster-guide').map((p) => p.id),
    ).toEqual(['demolition-jackhammer', 'dump-truck-tarp', 'tow-dump-trailer']);
    expect(getGarveeProductsForContext('deck-demolition-dumpster-cost').map((p) => p.id)).toEqual([
      'demolition-jackhammer',
      'dump-truck-tarp',
      'tow-dump-trailer',
    ]);
    expect(
      getGarveeProductsForContext('estate-cleanout-dumpster-vs-junk-removal').map((p) => p.id),
    ).toEqual(['stair-hand-truck', 'poly-dump-cart', 'dump-truck-tarp']);
    expect(getGarveeProductsForContext('kitchen-remodel-dumpster-size').map((p) => p.id)).toEqual([
      'stair-hand-truck',
      'poly-dump-cart',
      'dump-truck-tarp',
    ]);
    expect(getGarveeProductsForContext('roof-tear-off-dumpster-size').map((p) => p.id)).toEqual([
      'tow-dump-trailer',
      'dump-truck-tarp',
      'poly-dump-cart',
    ]);
  });

  test('builds self-serve vendor badge HTML with clean branded anchor text', () => {
    const html = buildFindADumpsterBadgeHtml(
      'https://findadumpster.net/operator/acme-roll-off',
      'Acme "Roll-Off" & Co',
    );
    expect(html).toContain('href="https://findadumpster.net/operator/acme-roll-off"');
    expect(html).toContain('>Listed on Find A Dumpster<');
    expect(html).toContain('Acme &quot;Roll-Off&quot; &amp; Co');
    expect(html).not.toContain('cheap dumpster');
  });
});
