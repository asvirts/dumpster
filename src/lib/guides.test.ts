import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseGuideMarkdown } from './guides';

describe('parseGuideMarkdown', () => {
  test('parses frontmatter and renders GFM tables', () => {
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
  });

  test('parses all real guide markdown files in src/content/guides', () => {
    const dir = join(import.meta.dir, '..', 'content', 'guides');
    const files = readdirSync(dir).filter((f) => f.endsWith('.md'));
    expect(files.length).toBeGreaterThanOrEqual(6);

    for (const file of files) {
      const slug = file.replace(/\.md$/, '');
      const raw = readFileSync(join(dir, file), 'utf8');
      const guide = parseGuideMarkdown(slug, raw);
      expect(guide.title.length).toBeGreaterThan(0);
      expect(guide.description.length).toBeGreaterThan(0);
      expect(guide.html.length).toBeGreaterThan(50);
    }
  });
});
