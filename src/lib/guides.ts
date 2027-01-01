import { marked } from 'marked';
import { z } from 'zod';

const guideFrontmatterSchema = z.object({
  title: z.string(),
  /** Shorter <title> for guides whose on-page title is too long for search results. */
  seoTitle: z.string().optional(),
  description: z.string(),
  category: z.string().default('general'),
  draft: z.boolean().default(false),
  /** Last meaningful content update — used for sitemap lastmod. */
  updated: z.coerce.date().optional(),
  image: z.string().optional(),
  imageAlt: z.string().optional(),
  imageCredit: z.string().optional(),
  imageCreditUrl: z.string().url().optional(),
});

export type GuideFrontmatter = z.infer<typeof guideFrontmatterSchema>;

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface Guide {
  slug: string;
  title: string;
  seoTitle?: string;
  description: string;
  category: string;
  draft: boolean;
  updated?: string;
  image?: string;
  imageAlt?: string;
  imageCredit?: string;
  imageCreditUrl?: string;
  html: string;
  faqs: GuideFaq[];
}

/** Strip basic inline markdown formatting into clean plain text for JSON-LD answers. */
function stripInlineMarkdown(md: string): string {
  return md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract Q&A pairs from a "## Frequently Asked Questions" (or "## FAQ") section so visible
 * guide FAQs stay in 1:1 sync with FAQPage JSON-LD without duplicating content in frontmatter.
 * Supports both "### Question?" subsections and "**Question?**" bold-lead paragraphs.
 */
export function extractGuideFaqs(markdownBody: string): GuideFaq[] {
  const faqHeading = /^##\s+(?:Frequently Asked Questions|FAQ|Preguntas frecuentes)\s*$/im.exec(markdownBody);
  if (!faqHeading || faqHeading.index == null) return [];

  const afterHeading = markdownBody.slice(faqHeading.index + faqHeading[0].length);
  const sectionStop = /\n(?:##\s+|---\s*$|\*\*Related guides:\*\*)/m.exec(afterHeading);
  const section = (sectionStop ? afterHeading.slice(0, sectionStop.index) : afterHeading).trim();
  if (!section) return [];

  const faqs: GuideFaq[] = [];

  // Pattern 1: ### Question heading followed by paragraph(s)
  const h3Matches = [...section.matchAll(/^###\s+(.+)$/gm)];
  if (h3Matches.length > 0) {
    for (let i = 0; i < h3Matches.length; i++) {
      const m = h3Matches[i];
      const question = stripInlineMarkdown(m[1]);
      const start = (m.index ?? 0) + m[0].length;
      const end = i + 1 < h3Matches.length ? (h3Matches[i + 1].index ?? section.length) : section.length;
      const answer = stripInlineMarkdown(section.slice(start, end));
      if (question && answer) {
        faqs.push({ question, answer });
      }
    }
    return faqs;
  }

  // Pattern 2: **Question?**\nAnswer paragraph
  const blocks = section.split(/\n\s*\n/);
  for (const block of blocks) {
    const m = block.trim().match(/^\*\*(.+?)\*\*\s*(?:\n|\s{2,})([\s\S]+)$/);
    if (m) {
      const question = stripInlineMarkdown(m[1]);
      const answer = stripInlineMarkdown(m[2]);
      if (question && answer) {
        faqs.push({ question, answer });
      }
    }
  }
  return faqs;
}

function parseFrontmatter(raw: string): { data: Record<string, unknown>; body: string } {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, body: normalized };
  }
  const [, yamlBlock, body] = match;
  const data: Record<string, unknown> = {};
  for (const line of yamlBlock.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    let val: string = trimmed.slice(colonIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (val === 'true') data[key] = true;
    else if (val === 'false') data[key] = false;
    else data[key] = val;
  }
  return { data, body };
}

export function parseGuideMarkdown(slug: string, raw: string): Guide {
  const { data, body } = parseFrontmatter(raw);
  const parsed = guideFrontmatterSchema.parse(data);
  const html = marked.parse(body, { gfm: true, async: false }) as string;
  const faqs = extractGuideFaqs(body);

  return {
    slug,
    title: parsed.title,
    seoTitle: parsed.seoTitle,
    description: parsed.description,
    category: parsed.category,
    draft: parsed.draft,
    updated: parsed.updated ? parsed.updated.toISOString() : undefined,
    image: parsed.image,
    imageAlt: parsed.imageAlt,
    imageCredit: parsed.imageCredit,
    imageCreditUrl: parsed.imageCreditUrl,
    html,
    faqs,
  };
}

let cachedGuides: Guide[] | null = null;

function loadGuides(): Guide[] {
  if (cachedGuides) return cachedGuides;

  // Vite build-time glob — bundles raw markdown strings with zero runtime fs I/O
  let modules: Record<string, string> = {};
  try {
    modules = import.meta.glob('../content/guides/*.md', {
      query: '?raw',
      eager: true,
      import: 'default',
    }) as Record<string, string>;
  } catch {
    // Non-Vite runtimes (e.g. bun test) do not implement import.meta.glob
    modules = {};
  }

  const list: Guide[] = [];
  for (const [filePath, raw] of Object.entries(modules)) {
    const fileName = filePath.split('/').pop() ?? '';
    const slug = fileName.replace(/\.md$/, '');
    if (!slug) continue;
    list.push(parseGuideMarkdown(slug, raw));
  }

  cachedGuides = list.sort((a, b) => a.title.localeCompare(b.title));
  return cachedGuides;
}

export function getAllGuides(opts?: { includeDrafts?: boolean }): Guide[] {
  const all = loadGuides();
  if (opts?.includeDrafts) return all;
  return all.filter((g) => !g.draft);
}

export function getGuideBySlug(slug: string): Guide | null {
  const found = loadGuides().find((g) => g.slug === slug && !g.draft);
  return found ?? null;
}

/**
 * Return a deterministic circular slice of sibling guides so every guide links to
 * related guides in its category and bridges cleanly across the full library.
 */
export function getRelatedGuides(
  currentSlug: string,
  count = 4,
  guides: readonly Guide[] = getAllGuides(),
): Guide[] {
  const published = guides.filter((g) => !g.draft);
  if (published.length <= 1 || count <= 0) return [];

  const ordered = [...published].sort(
    (a, b) => a.category.localeCompare(b.category) || a.slug.localeCompare(b.slug),
  );
  const idx = ordered.findIndex((g) => g.slug === currentSlug);
  const limit = Math.min(count, ordered.length - (idx >= 0 ? 1 : 0));

  if (idx === -1) {
    return ordered.slice(0, limit);
  }

  const picked: Guide[] = [];
  const seen = new Set<string>([currentSlug]);
  for (let step = 1; picked.length < limit && step < ordered.length; step++) {
    const forward = ordered[(idx + step) % ordered.length];
    if (forward && !seen.has(forward.slug)) {
      seen.add(forward.slug);
      picked.push(forward);
      if (picked.length >= limit) break;
    }
    const backward = ordered[(idx - step + ordered.length) % ordered.length];
    if (backward && !seen.has(backward.slug)) {
      seen.add(backward.slug);
      picked.push(backward);
    }
  }

  return picked;
}
