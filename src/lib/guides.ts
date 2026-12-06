import { marked } from 'marked';
import { z } from 'zod';

const guideFrontmatterSchema = z.object({
  title: z.string(),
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

export interface Guide {
  slug: string;
  title: string;
  description: string;
  category: string;
  draft: boolean;
  updated?: string;
  image?: string;
  imageAlt?: string;
  imageCredit?: string;
  imageCreditUrl?: string;
  html: string;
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

  return {
    slug,
    title: parsed.title,
    description: parsed.description,
    category: parsed.category,
    draft: parsed.draft,
    updated: parsed.updated ? parsed.updated.toISOString() : undefined,
    image: parsed.image,
    imageAlt: parsed.imageAlt,
    imageCredit: parsed.imageCredit,
    imageCreditUrl: parsed.imageCreditUrl,
    html,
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
