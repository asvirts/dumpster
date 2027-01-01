import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC_DIR = join(import.meta.dir, '..');

function readSrc(relPath: string): string {
  return readFileSync(join(SRC_DIR, relPath), 'utf8');
}

describe('Sprint 1 transparency, anti-cloaking, and search-intent invariants', () => {
  test('OperatorCard renders direct phone & website links and never routes per-operator buttons to /go/angi', () => {
    const src = readSrc('components/OperatorCard.tsx');
    expect(src).toContain('getOperatorContact');
    expect(src).toContain('contact.phone.href');
    expect(src).toContain('contact.website.href');
    expect(src).toContain('rel="nofollow noopener noreferrer"');
    expect(src).not.toContain('buildPartnerGoPath');
    expect(src).not.toContain('/go/angi');
    expect(src).not.toContain('trackAffiliateClick');
  });

  test('operator profile page renders direct phone & website visibly, hides empty dash rows, and positions PartnerQuoteBox below direct contact', () => {
    const src = readSrc('routes/_public/operator.$slug.tsx');
    expect(src).toContain('getOperatorContact');
    expect(src).toContain('getVisibleOperatorSpecRows');
    expect(src).toContain('contact.phone.href');
    expect(src).toContain('contact.website.href');
    expect(src).toContain('rel="nofollow noopener noreferrer"');
    expect(src).not.toContain("? `~${op.includedTonnage} tons` : '—'");
    expect(src).not.toContain("? `~${formatCurrency(op.overageRate)}/ton` : '—'");
    expect(src).not.toContain('<HeroQuoteCta');

    const directContactAsideIdx = src.indexOf('Direct hauler contact');
    const partnerBoxIdx = src.indexOf('<PartnerQuoteBox');
    expect(directContactAsideIdx).toBeGreaterThan(-1);
    expect(partnerBoxIdx).toBeGreaterThan(directContactAsideIdx);
  });

  test('PartnerQuoteBox never hijacks operator names with Check live rates or promises No Brokers', () => {
    const src = readSrc('components/PartnerQuoteBox.tsx');
    expect(src).not.toContain('Check live rates for');
    expect(src).not.toMatch(/no brokers|\$0 broker/i);
    expect(src).toContain('Compare Multiple Local Quotes (Partner Network)');
  });

  test('city page renders direct phone & website in comparison table and places PartnerQuoteBox below local haulers', () => {
    const src = readSrc('routes/_public/dumpster-rental.$state.$city.tsx');
    expect(src).toContain('Direct contact');
    expect(src).toContain('contact.phone.href');
    expect(src).toContain('contact.website.href');
    expect(src).toContain('rel="nofollow noopener noreferrer"');
    expect(src).not.toContain('buildPartnerGoPath');
    expect(src).not.toContain('city_table');
    expect(src).not.toContain('InlineQuoteStrip');

    // When ops exist, PartnerQuoteBox must appear after the OperatorCard lineup.
    const lineupIdx = src.indexOf('ops.map((op) => <OperatorCard');
    const partnerAfterLineupIdx = src.lastIndexOf('<PartnerQuoteBox');
    expect(lineupIdx).toBeGreaterThan(-1);
    expect(partnerAfterLineupIdx).toBeGreaterThan(lineupIdx);
  });

  test('state page only links active cities (>= 1 operator), shows direct contacts on operator cards, and places PartnerQuoteBox below local haulers', () => {
    const src = readSrc('routes/_public/dumpster-rental.$state.index.tsx');
    expect(src).toContain('listed.map((c) =>');
    expect(src).not.toContain('cities.map((c) =>');
    expect(src).not.toContain('Get local quotes');
    expect(src).not.toContain('buildPartnerGoPath');
    expect(src).toContain('contact.phone.href');
    expect(src).toContain('contact.website.href');
    expect(src).toContain('rel="nofollow noopener noreferrer"');

    const operatorsSectionIdx = src.indexOf('id="state-operators"');
    const partnerBoxIdx = src.indexOf('<PartnerQuoteBox');
    expect(operatorsSectionIdx).toBeGreaterThan(-1);
    expect(partnerBoxIdx).toBeGreaterThan(operatorsSectionIdx);
  });

  test('service detail page renders direct phone & website on operator cards without /go/angi hijack', () => {
    const src = readSrc('routes/_public/services.$slug.tsx');
    expect(src).toContain('getOperatorContact');
    expect(src).toContain('contact.phone.href');
    expect(src).toContain('contact.website.href');
    expect(src).not.toContain('buildPartnerGoPath');
    expect(src).not.toContain('service_op');
  });

  test('interactive DumpsterSizeEstimator is mounted on /sizes and /guides/dumpster-size-guide with no broken Size calculators claims', () => {
    const sizesIndex = readSrc('routes/_public/sizes.index.tsx');
    const guidesSlug = readSrc('routes/_public/guides.$slug.tsx');
    const home = readSrc('routes/_public/index.tsx');
    const about = readSrc('routes/_public/about.tsx');

    expect(sizesIndex).toContain('<DumpsterSizeEstimator');
    expect(guidesSlug).toContain('<DumpsterSizeEstimator');
    expect(guidesSlug).not.toContain('InlineQuoteStrip');
    expect(home).not.toContain('Size calculators');
    expect(about).toContain('hash="size-calculator"');
  });

  test('no stale 2026 editorial pricing/year leaks across public routes, services catalog, or guide bodies', () => {
    const checkedFiles = [
      'routes/_public/sizes.index.tsx',
      'routes/_public/sizes.$slug.tsx',
      'routes/_public/services.$slug.tsx',
      'routes/_public/calculators.index.tsx',
      'routes/_public/calculators.cubic-yard-calculator.tsx',
      'routes/_public/calculators.dumpster-weight-calculator.tsx',
      'routes/_public/dumpster-rental.$state.$city.tsx',
      'lib/services.ts',
    ];
    for (const rel of checkedFiles) {
      expect(readSrc(rel)).not.toContain('2026');
    }

    const sitemapSrc = readSrc('server/sitemap.ts');
    expect(sitemapSrc).toContain('/calculators');
    expect(sitemapSrc).toContain('/calculators/cubic-yard-calculator');
    expect(sitemapSrc).toContain('/calculators/dumpster-weight-calculator');

    const guidesDir = join(SRC_DIR, 'content', 'guides');
    for (const file of readdirSync(guidesDir).filter((f) => f.endsWith('.md'))) {
      const raw = readFileSync(join(guidesDir, file), 'utf8');
      // Strip frontmatter `updated: YYYY-MM-DD` metadata line, then assert zero 2026 editorial strings remain.
      const withoutUpdatedMeta = raw.replace(/^updated:\s*\d{4}-\d{2}-\d{2}\s*$/m, '');
      expect(withoutUpdatedMeta).not.toContain('2026');
    }
  });

  test('sitemap operator query requires verified status via listedOnCityPages', () => {
    const sitemapSrc = readSrc('server/sitemap.ts');
    expect(sitemapSrc).toContain(".from(operators)\n      .where(listedOnCityPages)");
    expect(sitemapSrc).not.toContain(".from(operators)\n      .where(publishedOperator)");
  });

  test('every <Link> or <a> targeting /search across components, routes, and guides carries rel="nofollow"', () => {
    function walk(dir: string): string[] {
      const out: string[] = [];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walk(full));
        else if (entry.name.endsWith('.tsx') || entry.name.endsWith('.md')) out.push(full);
      }
      return out;
    }

    const files = [
      ...walk(join(SRC_DIR, 'components')),
      ...walk(join(SRC_DIR, 'routes')),
      ...walk(join(SRC_DIR, 'content')),
    ];

    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      // No un-nofollowed markdown links to /search
      expect(src).not.toMatch(/\]\(\/search(?:[?#)]|$)/);
      // Every JSX <Link ... to="/search" ...> or <a ... href="/search..." ...> must include rel="nofollow"
      for (const match of src.matchAll(/<(?:Link|a)\b[^>]*?(?:to|href)=["']\/search[^"']*["'][^>]*>/gs)) {
        expect(match[0]).toContain('rel="nofollow"');
      }
    }
  });

  test('city, operator, and guide pages expose contextual internal links cleanly', () => {
    const citySrc = readSrc('routes/_public/dumpster-rental.$state.$city.tsx');
    expect(citySrc).toContain('serviceSlugForMaterial');
    expect(citySrc).toContain('Related services &amp; guides');
    expect(citySrc).not.toMatch(/<details[^>]*>\s*<summary[^>]*>\s*Related services &amp; guides/);
    expect(citySrc).toContain('to="/calculators/cubic-yard-calculator"');
    expect(citySrc).toContain('to="/calculators/dumpster-weight-calculator"');

    const opSrc = readSrc('routes/_public/operator.$slug.tsx');
    expect(opSrc).toContain('serviceSlugForMaterial');
    expect(opSrc).toContain('to="/services/$slug"');

    const guideSrc = readSrc('routes/_public/guides.$slug.tsx');
    expect(guideSrc).toContain('getRelatedGuides');
    expect(guideSrc).toContain('Related Guides');
  });
});
