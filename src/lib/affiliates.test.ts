import { describe, expect, test } from 'bun:test';
import {
  PARTNER_CATALOG,
  buildPartnerGoPath,
  buildPartnerTargetUrl,
  buildSubId,
  getPartnerEnvStatus,
  isAffiliatePartnerId,
  normalizePhoneHref,
  resolvePublicMonetization,
} from './affiliates';

describe('affiliates', () => {
  test('validates partner ids against fixed allowlist', () => {
    expect(isAffiliatePartnerId('thumbtack')).toBe(true);
    expect(isAffiliatePartnerId('angi')).toBe(true);
    expect(isAffiliatePartnerId('bark')).toBe(true);
    expect(isAffiliatePartnerId('loadup')).toBe(true);
    expect(isAffiliatePartnerId('gotjunk')).toBe(true);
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
    expect(buildPartnerGoPath('angi')).toBe('/go/angi');
  });

  test('getPartnerEnvStatus lists all 5 partners accurately', () => {
    const rows = getPartnerEnvStatus({
      AFFILIATE_ANGI_URL: 'https://cj.example/123',
      AFFILIATE_LOADUP_URL: 'javascript:bad()',
    });
    expect(rows).toHaveLength(5);
    expect(rows.find((r) => r.id === 'angi')?.configured).toBe(true);
    expect(rows.find((r) => r.id === 'loadup')?.configured).toBe(false);
    expect(rows.find((r) => r.id === 'thumbtack')?.configured).toBe(false);
  });
});
