import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractGuideFaqs, getRelatedGuides, parseGuideMarkdown } from './guides';

describe('parseGuideMarkdown', () => {
  test('parses frontmatter, GFM tables, and FAQ sections', () => {
    const raw = `---
title: Test Guide
description: A short test description.
updated: 2026-08-09
category: basics
image: /guides/test.jpg
imageAlt: Test alt
---

Hello **world**.

| Size | Price |
|------|-------|
| 10-yard | $300 |

## Frequently Asked Questions

### How much does a 10-yard cost?
Typically **$300** for a 7-day rental. See our [size guide](/sizes/10-yard).

### Do I need a permit?
Only for street placement.
`;
    const guide = parseGuideMarkdown('test-guide', raw);
    expect(guide.slug).toBe('test-guide');
    expect(guide.title).toBe('Test Guide');
    expect(guide.description).toBe('A short test description.');
    expect(guide.category).toBe('basics');
    expect(guide.draft).toBe(false);
    expect(guide.updated?.slice(0, 10)).toBe('2026-08-09');
    expect(guide.image).toBe('/guides/test.jpg');
    expect(guide.html).toContain('<strong>world</strong>');
    expect(guide.html).toContain('<table>');
    expect(guide.html).toContain('<td>$300</td>');
    expect(guide.faqs).toEqual([
      {
        question: 'How much does a 10-yard cost?',
        answer: 'Typically $300 for a 7-day rental. See our size guide.',
      },
      {
        question: 'Do I need a permit?',
        answer: 'Only for street placement.',
      },
    ]);
  });

  test('extractGuideFaqs supports legacy bold-question FAQ blocks', () => {
    const md = `## Frequently Asked Questions

**What size fits a roof?**  
A 20-yard roll-off fits most single-layer roofs.

## Bottom Line
Done.
`;
    expect(extractGuideFaqs(md)).toEqual([
      {
        question: 'What size fits a roof?',
        answer: 'A 20-yard roll-off fits most single-layer roofs.',
      },
    ]);
  });

  test('parses all real guide markdown files with non-truncated metadata, depth, and FAQs', () => {
    const dir = join(import.meta.dir, '..', 'content', 'guides');
    const files = readdirSync(dir).filter((f) => f.endsWith('.md'));
    expect(files.length).toBeGreaterThanOrEqual(19);

    const requiredProjectGuides = [
      'roof-tear-off-dumpster-size',
      'deck-demolition-dumpster-cost',
      'concrete-driveway-removal-dumpster-guide',
      'estate-cleanout-dumpster-vs-junk-removal',
      'kitchen-remodel-dumpster-size',
    ];
    for (const slug of requiredProjectGuides) {
      expect(files).toContain(`${slug}.md`);
      const raw = readFileSync(join(dir, `${slug}.md`), 'utf8');
      const guide = parseGuideMarkdown(slug, raw);
      expect(guide.category).toBe('projects');
      expect(guide.draft).toBe(false);
      expect(guide.faqs.length).toBeGreaterThanOrEqual(5);
    }

    const requiredIntentGuides: Array<{ slug: string; category: string }> = [
      { slug: 'can-you-put-furniture-in-a-dumpster', category: 'materials' },
      { slug: 'can-you-put-concrete-in-a-dumpster', category: 'materials' },
      { slug: 'can-you-put-electronics-in-a-dumpster', category: 'materials' },
      { slug: 'how-long-can-you-rent-a-dumpster', category: 'basics' },
    ];
    for (const { slug, category } of requiredIntentGuides) {
      expect(files).toContain(`${slug}.md`);
      const raw = readFileSync(join(dir, `${slug}.md`), 'utf8');
      const guide = parseGuideMarkdown(slug, raw);
      expect(guide.category).toBe(category);
      expect(guide.draft).toBe(false);
      expect(guide.faqs.length).toBeGreaterThanOrEqual(5);
    }

    for (const file of files) {
      const slug = file.replace(/\.md$/, '');
      const raw = readFileSync(join(dir, file), 'utf8');
      const guide = parseGuideMarkdown(slug, raw);
      expect(guide.title.length).toBeGreaterThan(0);
      expect(guide.description.length).toBeGreaterThanOrEqual(110);
      expect(guide.description.length).toBeLessThanOrEqual(160);
      expect(guide.html.length).toBeGreaterThan(2000);
      expect(guide.faqs.length).toBeGreaterThanOrEqual(4);
      expect(guide.title).not.toContain('2026');
      expect(guide.description).not.toContain('2026');
      expect(guide.html).not.toContain('2026');
      for (const f of guide.faqs) {
        expect(f.answer).not.toContain('Related guides:');
      }
    }
  });

  test('getRelatedGuides forms a deterministic circular graph covering every published guide equally', () => {
    const dir = join(import.meta.dir, '..', 'content', 'guides');
    const guides = readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => parseGuideMarkdown(f.replace(/\.md$/, ''), readFileSync(join(dir, f), 'utf8')));

    const inbound = new Map<string, number>();
    for (const g of guides) {
      const related = getRelatedGuides(g.slug, 4, guides);
      expect(related).toHaveLength(4);
      expect(related.map((r) => r.slug)).not.toContain(g.slug);
      expect(new Set(related.map((r) => r.slug)).size).toBe(4);
      // Deterministic on repeated calls
      expect(getRelatedGuides(g.slug, 4, guides).map((r) => r.slug)).toEqual(
        related.map((r) => r.slug),
      );
      for (const r of related) {
        inbound.set(r.slug, (inbound.get(r.slug) ?? 0) + 1);
      }
    }

    // Every published guide receives symmetric inbound links from 4 sibling guides
    for (const g of guides) {
      expect(inbound.get(g.slug)).toBe(4);
    }

    // Edge cases: small/empty lists & drafts excluded
    expect(getRelatedGuides('only', 4, [guides[0]])).toEqual([]);
    expect(getRelatedGuides(guides[0].slug, 0, guides)).toEqual([]);
    const withDraft = [{ ...guides[0] }, { ...guides[1], draft: true }];
    expect(getRelatedGuides(guides[0].slug, 4, withDraft)).toEqual([]);
  });
});
