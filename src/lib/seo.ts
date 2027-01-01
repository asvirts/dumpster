import { CANONICAL_HOST } from './canonical-url';
import { BRAND } from './constants';
import { formatCurrency } from './geo';
import { sanitizeHttpUrl } from './urls';

/** Canonical origin for canonical links, OG URLs, and default social images. */
export const SITE_ORIGIN = `https://${CANONICAL_HOST}`;

/** High-CTR homepage SERP title (62 chars, non-truncating) targeting local & low-price queries. */
export const HOME_PAGE_TITLE =
  'Dumpster Rental Near Me (2027): Compare Local Prices From $299';

/** High-CTR homepage meta description reinforcing starting prices & direct local hauler contacts. */
export const HOME_PAGE_DESCRIPTION =
  'Compare local dumpster rental companies near you from $299. Affordable 10–40 yd roll-offs, direct hauler contacts, permit notes, sizing specs & quotes.';

export function canonicalUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_ORIGIN}${p === '/' ? '/' : p.replace(/\/+$/, '')}`;
}

export type PageSeoHeadInput = {
  /** Canonical path (e.g. "/" or "/dumpster-rental/il/chicago"). */
  path: string;
  title: string;
  description: string;
  /** Emits "noindex, follow" and omits canonical + og:url to avoid mixed signals. */
  noIndex?: boolean;
  ogType?: 'website' | 'article';
  ogImage?: string;
  /** ISO timestamp for article:modified_time (when ogType === 'article'). */
  modifiedTime?: string;
  /** og:locale, e.g. "es_US". Omitted for English pages. */
  locale?: string;
  /** hreflang links to the other language version. Dropped when the page is noindex. */
  alternates?: ReadonlyArray<{ rel: 'alternate'; hrefLang: string; href: string }>;
};

/**
 * Shared TanStack Router `head()` builder for public pages.
 * Keeps canonical links, Open Graph, Twitter cards, and robots tags consistent.
 */
export function pageSeoHead(input: PageSeoHeadInput) {
  const description = metaDescription(input.description);
  const canonical = input.noIndex ? null : canonicalUrl(input.path);
  const ogImage = input.ogImage
    ? new URL(input.ogImage, SITE_ORIGIN).toString()
    : `${SITE_ORIGIN}/og-image.png`;
  const ogType = input.ogType ?? 'website';

  const meta: Array<Record<string, string>> = [
    { title: input.title },
    { name: 'description', content: description },
    {
      name: 'robots',
      content: input.noIndex
        ? 'noindex, follow'
        : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
    },
    { property: 'og:title', content: input.title },
    { property: 'og:description', content: description },
    { property: 'og:type', content: ogType },
    ...(input.locale ? [{ property: 'og:locale', content: input.locale }] : []),
    ...(canonical ? [{ property: 'og:url', content: canonical }] : []),
    { property: 'og:image', content: ogImage },
    { name: 'twitter:title', content: input.title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: ogImage },
    ...(ogType === 'article' && input.modifiedTime
      ? [{ property: 'article:modified_time', content: input.modifiedTime }]
      : []),
  ];

  const links: Array<{ rel: string; href: string; hrefLang?: string }> = canonical
    ? [{ rel: 'canonical', href: canonical }, ...(input.alternates ?? [])]
    : [];
  return { meta, links };
}

export function pageTitle(parts: string | string[]): string {
  const list = Array.isArray(parts) ? parts : [parts];
  return [...list, BRAND.name].join(' | ');
}

/** Guide titles keep the site name only when the whole title stays short enough for search results. */
const GUIDE_TITLE_MAX = 65;

export function guidePageTitle(guide: { title: string; seoTitle?: string }): string {
  const base = guide.seoTitle ?? guide.title;
  const branded = pageTitle(base);
  return branded.length <= GUIDE_TITLE_MAX ? branded : base;
}

/**
 * Meta description capped at `max` characters, cut at a word boundary with an ellipsis rather
 * than mid-word. Whitespace is collapsed.
 */
export function metaDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  // The cut already ends on a whole word when the next character is a space.
  const lastSpace = clean[max - 1] === ' ' ? cut.length : cut.lastIndexOf(' ');
  const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
  return base.replace(/[\s,;:.\-–—]+$/, '') + '…';
}

export type PriceRange = { min: number; max: number };

/** Compute observed min/max published price across operators serving a market. */
export function operatorPriceRange(
  ops: ReadonlyArray<{ pricingMin?: number | null; pricingMax?: number | null }>,
): PriceRange | null {
  let min = Infinity;
  let max = -Infinity;
  for (const op of ops) {
    if (
      op.pricingMin != null &&
      op.pricingMax != null &&
      op.pricingMin > 0 &&
      op.pricingMax >= op.pricingMin
    ) {
      if (op.pricingMin < min) min = op.pricingMin;
      if (op.pricingMax > max) max = op.pricingMax;
    }
  }
  return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null;
}

/** Minimum hauler count before displaying an explicit count in SERP titles. */
const MIN_COUNT_IN_TITLE = 4;

/**
 * SERP title for city landings — keyword front-loaded, with starting price (preferring live
 * published operator prices, falling back to city pricing notes) and hauler count when >= 4.
 */
export function cityPageTitle(
  cityName: string,
  state: string,
  opts?: { operatorCount?: number; minPrice?: number | null; pricingNotes?: string | null },
): string {
  const count = opts?.operatorCount ?? 0;
  const minPrice =
    opts?.minPrice != null && opts.minPrice > 0
      ? opts.minPrice
      : minPriceFromNotes(opts?.pricingNotes);

  if (count >= MIN_COUNT_IN_TITLE && minPrice != null) {
    return `${cityName}, ${state} Dumpster Rental: ${count} Local Haulers (${formatCurrency(minPrice)}+)`;
  }
  if (minPrice != null) {
    const withLocal = `${cityName}, ${state} Dumpster Rental (${formatCurrency(minPrice)}+) — Local Haulers`;
    if (withLocal.length <= 62) return withLocal;
    return `${cityName}, ${state} Dumpster Rental: Local Haulers (${formatCurrency(minPrice)}+)`;
  }
  if (count >= MIN_COUNT_IN_TITLE) {
    return `${cityName}, ${state} Dumpster Rental — ${count} Local Haulers`;
  }
  const withPrices = `${cityName}, ${state} Dumpster Rental — Local Haulers & Prices`;
  return withPrices.length <= 62
    ? withPrices
    : `${cityName}, ${state} Dumpster Rental — Local Haulers`;
}

/** SERP title for state directory pages. */
export function statePageTitle(
  name: string,
  abbr: string,
  operatorCount = 0,
): string {
  if (operatorCount >= MIN_COUNT_IN_TITLE) {
    return `${name} Dumpster Rental (${abbr}) — ${operatorCount} Local Haulers`;
  }
  const withHook = `${name} Dumpster Rental (${abbr}) — Local Haulers & Prices`;
  if (withHook.length <= 60) return withHook;
  const compact = `${name} Dumpster Rental (${abbr}) — Local Haulers`;
  return compact.length <= 60 ? compact : pageTitle(`${name} Dumpster Rental (${abbr})`);
}

/**
 * SERP meta for city landings. Prefers live operator counts and published price ranges over
 * city notes, kept concise (~135–158 chars) so snippets never truncate mid-thought.
 */
export function cityPageDescription(opts: {
  cityName: string;
  state: string;
  operatorCount?: number;
  priceRange?: PriceRange | null;
  pricingNotes?: string | null;
  hasSameDay?: boolean;
}): string {
  const { cityName, state } = opts;
  const count = opts.operatorCount ?? 0;
  const priceText = formatPriceRange(opts.priceRange) ?? priceRangeFromNotes(opts.pricingNotes);
  const priceClause = priceText ? ` (${priceText})` : '';
  const featureClause = opts.hasSameDay
    ? 'same-day delivery & permit notes'
    : 'driveway & permit notes';

  const core =
    count >= MIN_COUNT_IN_TITLE
      ? `Compare ${count} local ${cityName}, ${state} dumpster haulers${priceClause}. 10–40 yd roll-offs, ${featureClause}. Direct phone & website listings.`
      : `Compare local dumpster rentals in ${cityName}, ${state}${priceClause}. 10–40 yd roll-offs, ${featureClause}. Direct hauler specs & quotes.`;
  return metaDescription(core);
}

/**
 * Concise, conversion-focused SERP title (targeting <= 60 chars) for operator profiles so
 * listings stand out directly beneath an operator's own site for branded & local searches.
 */
export function operatorPageTitle(opts: {
  name: string;
  hqCity?: string | null;
  hqState?: string | null;
  minPrice?: number | null;
}): string {
  const name = opts.name.trim();
  const minPrice = opts.minPrice != null && opts.minPrice > 0 ? opts.minPrice : null;
  const priceSuffix = minPrice != null ? ` (${formatCurrency(minPrice)}+)` : '';
  const hasDumpsterWord = /dumpster|roll[\s-]?off/i.test(name);
  const cityInName = Boolean(
    opts.hqCity && name.toLowerCase().includes(opts.hqCity.trim().toLowerCase()),
  );

  if (opts.hqCity && opts.hqState && !cityInName) {
    const loc = `${opts.hqCity}, ${opts.hqState}`;
    const suffix = hasDumpsterWord ? 'Prices & Quotes' : 'Dumpster Rental';
    const full = `${name} — ${loc} ${suffix}${priceSuffix}`;
    if (full.length <= 62) return full;
    const withoutPrice = `${name} — ${loc} ${suffix}`;
    if (withoutPrice.length <= 62) return withoutPrice;
  }

  const shortSuffix = hasDumpsterWord ? 'Prices & Quotes' : 'Dumpster Prices & Quotes';
  const candidate = `${name} — ${shortSuffix}${priceSuffix}`;
  if (candidate.length <= 62) return candidate;

  const compact = `${name} — Prices & Quotes${priceSuffix}`;
  if (compact.length <= 62) return compact;

  return `${name} — Prices & Quotes`;
}

/**
 * Conversion-focused SERP meta description for operator profiles: leads with local hauler
 * location, pricing (published or area average), sizes, and direct-contact + comparison CTA.
 */
export function operatorPageDescription(opts: {
  name: string;
  hqCity?: string | null;
  hqState?: string | null;
  pricingMin?: number | null;
  pricingMax?: number | null;
  areaAverage?: { avgMin: number; avgMax: number } | null;
  sizes?: number[];
  otherOperatorCount?: number;
  sameDayCapable?: boolean | null;
  drivewaySuitable?: boolean | null;
  description?: string | null;
}): string {
  const loc = opts.hqCity && opts.hqState ? ` in ${opts.hqCity}, ${opts.hqState}` : '';
  const priceRange =
    opts.pricingMin != null && opts.pricingMax != null && opts.pricingMin > 0
      ? `${formatCurrency(opts.pricingMin)}–${formatCurrency(opts.pricingMax)}`
      : null;
  const avgRange =
    !priceRange && opts.areaAverage
      ? `area avg ${formatCurrency(opts.areaAverage.avgMin)}–${formatCurrency(opts.areaAverage.avgMax)}`
      : null;
  const priceClause = priceRange ? ` (${priceRange})` : avgRange ? ` (${avgRange})` : '';

  const sortedSizes = [...(opts.sizes ?? [])].sort((a, b) => a - b);
  const sizeClause =
    sortedSizes.length >= 2
      ? `${sortedSizes[0]}–${sortedSizes[sortedSizes.length - 1]} yd roll-offs`
      : sortedSizes.length === 1
        ? `${sortedSizes[0]} yd roll-offs`
        : 'roll-off dumpsters';

  const perks: string[] = [sizeClause];
  if (opts.sameDayCapable) perks.push('same-day options');
  else if (opts.drivewaySuitable) perks.push('driveway-safe delivery');

  const cta =
    opts.otherOperatorCount && opts.otherOperatorCount >= 1 && opts.hqCity
      ? `Direct phone, website & ${opts.otherOperatorCount} other ${opts.hqCity} hauler${opts.otherOperatorCount === 1 ? '' : 's'}.`
      : 'Direct phone, website, accepted materials & container sizes.';

  return metaDescription(
    `${opts.name}: local dumpster rental${loc}${priceClause}. ${capitalize(perks.join(', '))}. ${cta}`,
  );
}

function capitalize(str: string): string {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

function formatPriceRange(range?: PriceRange | null): string | null {
  if (!range || range.min <= 0 || range.max < range.min) return null;
  return range.min === range.max
    ? formatCurrency(range.min)
    : `${formatCurrency(range.min)}–${formatCurrency(range.max)}`;
}

/** Pull a short pricing hint (e.g. "$350–$650") from freeform city notes. */
function priceRangeFromNotes(notes?: string | null): string | null {
  if (!notes?.trim()) return null;
  const range = notes.match(/\$[\d,]+(?:\s*[–—-]\s*\$?[\d,]+)?/);
  return range ? range[0].replace(/\s+/g, '') : null;
}

/** Extract the starting (minimum) dollar figure from city pricing notes, e.g. "$340–$620" -> 340. */
export function minPriceFromNotes(notes?: string | null): number | null {
  const raw = priceRangeFromNotes(notes);
  if (!raw) return null;
  const m = raw.match(/^\$([\d,]+)/);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function operatorJsonLd(op: {
  name: string;
  description: string | null;
  phone: string | null;
  website: string | null;
  hqCity: string | null;
  hqState: string | null;
  slug: string;
  siteUrl: string;
  pricingMin?: number | null;
  pricingMax?: number | null;
  /** Service-area cities as "Name, ST". */
  areaServed?: string[];
}) {
  const profileUrl = `${op.siteUrl}/operator/${op.slug}`;
  // The company's own site, without our UTM tags; the profile page when it has none.
  const website = sanitizeHttpUrl(op.website);
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${profileUrl}#business`,
    name: op.name,
    description: op.description ?? undefined,
    telephone: op.phone ?? undefined,
    url: website ?? profileUrl,
    sameAs: website ? [website] : undefined,
    mainEntityOfPage: profileUrl,
    priceRange:
      op.pricingMin != null && op.pricingMax != null
        ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
        : undefined,
    areaServed: op.areaServed?.length
      ? op.areaServed.map((name) => ({ '@type': 'City', name }))
      : undefined,
    address:
      op.hqCity && op.hqState
        ? {
            '@type': 'PostalAddress',
            addressLocality: op.hqCity,
            addressRegion: op.hqState,
            addressCountry: 'US',
          }
        : undefined,
  };
}

export function itemListJsonLd(
  items: { name: string; url: string }[],
  listName: string,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: listName,
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      url: item.url,
    })),
  };
}

export function breadcrumbJsonLd(crumbs: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };
}

export function organizationJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: BRAND.name,
    url: siteUrl,
    logo: `${siteUrl}/logo-mark.png`,
    description: BRAND.description,
    parentOrganization: {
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
    },
  };
}

export function webSiteJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BRAND.name,
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };
}

export function articleJsonLd(article: {
  title: string;
  description: string;
  url: string;
  siteUrl: string;
  image?: string;
  /** ISO dates. */
  datePublished?: string;
  dateModified?: string;
  /** BCP 47 language of the article. Omitted for English pages. */
  inLanguage?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    inLanguage: article.inLanguage,
    headline: article.title,
    description: article.description,
    mainEntityOfPage: article.url,
    image: article.image ? [article.image] : undefined,
    datePublished: article.datePublished ?? article.dateModified,
    dateModified: article.dateModified ?? article.datePublished,
    author: {
      '@type': 'Organization',
      name: BRAND.name,
      url: article.siteUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: BRAND.name,
      url: article.siteUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${article.siteUrl}/logo-mark.png`,
      },
    },
  };
}

export function webApplicationJsonLd(app: {
  name: string;
  description: string;
  url: string;
  siteUrl: string;
  applicationCategory?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: app.name,
    description: app.description,
    url: app.url,
    applicationCategory: app.applicationCategory ?? 'UtilitiesApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    publisher: {
      '@type': 'Organization',
      name: BRAND.name,
      url: app.siteUrl,
    },
  };
}
