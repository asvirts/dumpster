import { parseGuideMarkdown, type Guide } from './guides';

let cached: Guide[] | null = null;

/** Spanish guides from src/content/es, served at /es/$slug. */
export function getAllEsGuides(): Guide[] {
  if (cached) return cached;

  let modules: Record<string, string> = {};
  try {
    modules = import.meta.glob('../content/es/*.md', {
      query: '?raw',
      eager: true,
      import: 'default',
    }) as Record<string, string>;
  } catch {
    // Non-Vite runtimes (e.g. bun test) do not implement import.meta.glob
    modules = {};
  }

  cached = Object.entries(modules)
    .map(([filePath, raw]) =>
      parseGuideMarkdown((filePath.split('/').pop() ?? '').replace(/\.md$/, ''), raw),
    )
    .filter((g) => !g.draft)
    .sort((a, b) => a.title.localeCompare(b.title));
  return cached;
}

export function getEsGuideBySlug(slug: string): Guide | null {
  return getAllEsGuides().find((g) => g.slug === slug) ?? null;
}
