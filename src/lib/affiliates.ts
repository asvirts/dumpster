import {
  ANGI_CATEGORY_CATALOG,
  extractCjLinkId,
  resolveAngiCategoryId,
  type AngiCategoryId,
} from './angi-links';
import { formatPhone } from './geo';
import { isSafeHttpUrl } from './urls';

export type AffiliatePartnerId =
  | 'thumbtack'
  | 'angi'
  | 'bark'
  | 'loadup'
  | 'gotjunk'
  | 'garvee';
export type AffiliateCategory = 'dumpster' | 'junk' | 'gear';

export type AffiliateEnvKey =
  | 'AFFILIATE_THUMBTACK_URL'
  | 'AFFILIATE_ANGI_URL'
  | 'AFFILIATE_BARK_URL'
  | 'AFFILIATE_LOADUP_URL'
  | 'AFFILIATE_GOTJUNK_URL'
  | 'AFFILIATE_GARVEE_URL';

export type AffiliateEnv = Partial<
  Record<
    | AffiliateEnvKey
    | 'PAY_PER_CALL_PHONE'
    | 'PAY_PER_CALL_LABEL'
    | 'PAY_PER_CALL_HOURS'
    | 'PAY_PER_CALL_PARTNER',
    string
  >
>;

export const GARVEE_CJ_ADVERTISER_ID = '7305404';
export const GARVEE_EVERGREEN_CJ_URL =
  'https://www.kqzyfj.com/click-101952308-17010228';

export type GarveeProductId =
  | 'garden-dump-cart'
  | 'poly-dump-cart'
  | 'demolition-jackhammer'
  | 'tow-dump-trailer'
  | 'dump-truck-tarp'
  | 'stair-hand-truck';

export type GarveeProductEntry = {
  id: GarveeProductId;
  cjLinkId: string;
  name: string;
  price: string;
  badge: string;
  blurb: string;
  ctaLabel: string;
  clickUrl: string;
};

export const GARVEE_PRODUCTS: Record<GarveeProductId, GarveeProductEntry> = {
  'garden-dump-cart': {
    id: 'garden-dump-cart',
    cjLinkId: '17043079',
    name: 'GARVEE 1200 lb Steel Garden Dump Cart',
    price: '$152.99',
    badge: 'Steel mesh · 1,200 lb',
    blurb:
      'Quick-release steel utility cart with removable sides for hauling yard brush, gravel, firewood, and light demo debris.',
    ctaLabel: 'View Steel Dump Cart',
    clickUrl:
      'https://www.jdoqocy.com/click-101952308-17043079?url=https%3A%2F%2Fwww.garvee.com%2Fproducts%2Fgarvee-garden-dump-cart-1200-lb-pho-34sgizlu',
  },
  'poly-dump-cart': {
    id: 'poly-dump-cart',
    cjLinkId: '17043079',
    name: 'GARVEE 1200 lb Heavy-Duty Poly Dump Cart',
    price: '$175.99',
    badge: 'Rust-proof poly · 1,200 lb',
    blurb:
      'Heavy-duty poly tub dump wagon built for wet mulch, soil, concrete chunks, and driveway cleanup loads.',
    ctaLabel: 'View Poly Dump Cart',
    clickUrl:
      'https://www.jdoqocy.com/click-101952308-17043079?url=https%3A%2F%2Fwww.garvee.com%2Fproducts%2Fgarvee-poly-dump-cart-heavy-duty-pho-34sgxj2p',
  },
  'demolition-jackhammer': {
    id: 'demolition-jackhammer',
    cjLinkId: '17043079',
    name: 'GARVEE 2200W Demolition Jack Hammer w/ Chisels',
    price: '$202.99',
    badge: '2200W demo · chisels incl.',
    blurb:
      'Break up concrete slabs, patio footings, brick walls, and heavy masonry faster before loading a roll-off container.',
    ctaLabel: 'View Demolition Hammer',
    clickUrl:
      'https://www.jdoqocy.com/click-101952308-17043079?url=https%3A%2F%2Fwww.garvee.com%2Fproducts%2F2200w-demolition-jack-hammer-pho-0zv51egp',
  },
  'tow-dump-trailer': {
    id: 'tow-dump-trailer',
    cjLinkId: '17043079',
    name: 'GARVEE 1600 lb Tow-Behind Steel Dump Trailer',
    price: '$330.99',
    badge: 'Tow-behind · 1,600 lb',
    blurb:
      'Hitch to a lawn tractor or ATV/UTV to haul 17 cu ft of brush, soil, gravel, or heavy job-site debris to your dumpster.',
    ctaLabel: 'View Steel Dump Trailer',
    clickUrl:
      'https://www.jdoqocy.com/click-101952308-17043079?url=https%3A%2F%2Fwww.garvee.com%2Fproducts%2Fgarvee-atv-utv-trailer-tow-behind-ppg-344l1l5u',
  },
  'dump-truck-tarp': {
    id: 'dump-truck-tarp',
    cjLinkId: '17043079',
    name: 'GARVEE 7.5×18 ft Heavy-Duty Mesh Dumpster Tarp',
    price: '$87.99',
    badge: '7.5×18 ft · heavy mesh',
    blurb:
      'Reinforced PVC-coated mesh tarp with brass grommets to cover open roll-off loads and keep windblown debris contained.',
    ctaLabel: 'View Dumpster Tarp',
    clickUrl:
      'https://www.jdoqocy.com/click-101952308-17043079?url=https%3A%2F%2Fwww.garvee.com%2Fproducts%2Fgarvee-dump-truck-tarp-7-5x18-pth-33gqa7mx',
  },
  'stair-hand-truck': {
    id: 'stair-hand-truck',
    cjLinkId: '17043079',
    name: 'GARVEE Heavy-Duty Stair-Climbing Hand Truck',
    price: '$76.99',
    badge: 'Stair-climbing · tri-wheel',
    blurb:
      'Heavy-duty stair-climbing hand truck for hauling appliances, boxed estate items, and basement cleanout loads to the bin.',
    ctaLabel: 'View Stair Hand Truck',
    clickUrl:
      'https://www.jdoqocy.com/click-101952308-17043079?url=https%3A%2F%2Fwww.garvee.com%2Fproducts%2Fstair-climbing-cart-pis-00weep4f',
  },
};

export const GARVEE_PRODUCT_ORDER: readonly GarveeProductId[] = [
  'tow-dump-trailer',
  'demolition-jackhammer',
  'poly-dump-cart',
  'garden-dump-cart',
  'dump-truck-tarp',
  'stair-hand-truck',
];

const GARVEE_HEAVY_DEMO_RE =
  /(?:construction|demolition|\bdemo\b|concrete|masonry|brick|asphalt|heavy[-_\s]?debris|slab|jackhammer)/;
const GARVEE_YARD_RE =
  /(?:(?<![0-9][-_\s])(?<![0-9])\byard\b|backyard|brush|dirt|soil|mulch|land[-_\s]?clear|tree|stump|sod|garden|landscap)/;
const GARVEE_CLEANOUT_RE =
  /(?:estate|garage|basement|attic|residential|cleanout|clean[-_\s]?out|household|junk|mattress|furniture|moving|bagster|\btv\b)/;

export function isGarveeProductId(value: string | undefined): value is GarveeProductId {
  return Boolean(value && Object.prototype.hasOwnProperty.call(GARVEE_PRODUCTS, value));
}

export function getGarveeProductsForContext(
  hint?: string,
  limit = 3,
): GarveeProductEntry[] {
  const capped = Math.max(0, Math.floor(limit));
  if (capped === 0) return [];

  const normalized = hint?.trim().toLowerCase() ?? '';
  let preferred: readonly GarveeProductId[];

  if (normalized && GARVEE_HEAVY_DEMO_RE.test(normalized)) {
    preferred = ['demolition-jackhammer', 'dump-truck-tarp', 'tow-dump-trailer'];
  } else if (normalized && GARVEE_YARD_RE.test(normalized)) {
    preferred = ['tow-dump-trailer', 'poly-dump-cart', 'garden-dump-cart'];
  } else if (normalized && GARVEE_CLEANOUT_RE.test(normalized)) {
    preferred = ['stair-hand-truck', 'poly-dump-cart', 'dump-truck-tarp'];
  } else {
    preferred = ['tow-dump-trailer', 'dump-truck-tarp', 'poly-dump-cart'];
  }

  const seen = new Set<GarveeProductId>();
  const ordered: GarveeProductEntry[] = [];
  for (const id of [...preferred, ...GARVEE_PRODUCT_ORDER]) {
    if (seen.has(id)) continue;
    seen.add(id);
    ordered.push(GARVEE_PRODUCTS[id]);
    if (ordered.length >= capped) break;
  }
  return ordered;
}

export type PartnerCatalogEntry = {
  id: AffiliatePartnerId;
  name: string;
  publicTitle: string;
  category: AffiliateCategory;
  network: string;
  envKey: AffiliateEnvKey;
  subIdParam: string;
  defaultUrl: string;
  ctaLabel: string;
  badge: string;
  blurb: string;
};

export const PARTNER_CATALOG: Record<AffiliatePartnerId, PartnerCatalogEntry> = {
  thumbtack: {
    id: 'thumbtack',
    name: 'Thumbtack',
    publicTitle: 'Compare Local Pros',
    category: 'dumpster',
    network: 'Impact',
    envKey: 'AFFILIATE_THUMBTACK_URL',
    subIdParam: 'subId1',
    defaultUrl: 'https://www.thumbtack.com/k/dumpster-rentals/near-me',
    ctaLabel: 'Compare Free Quotes',
    badge: 'Fast online quotes',
    blurb: 'See local availability, reviews, and compare free dumpster quotes.',
  },
  angi: {
    id: 'angi',
    name: 'Angi',
    publicTitle: 'Match With Local Haulers',
    category: 'dumpster',
    network: 'CJ Affiliate',
    envKey: 'AFFILIATE_ANGI_URL',
    subIdParam: 'sid',
    defaultUrl: 'https://www.angi.com/nearme/dumpster-rental/',
    ctaLabel: 'Get Free Quotes',
    badge: 'Nationwide network',
    blurb: 'Enter your ZIP code to match with prescreened local waste & hauling pros.',
  },
  bark: {
    id: 'bark',
    name: 'Bark',
    publicTitle: 'Request Multiple Quotes',
    category: 'dumpster',
    network: 'Awin',
    envKey: 'AFFILIATE_BARK_URL',
    subIdParam: 'clickref',
    defaultUrl: 'https://www.bark.com/en/us/services/waste-clearance/',
    ctaLabel: 'Request Free Quotes',
    badge: 'Multi-pro quotes',
    blurb: 'Submit one project request and receive competing local quotes.',
  },
  loadup: {
    id: 'loadup',
    name: 'LoadUp',
    publicTitle: 'Upfront Junk Pickup',
    category: 'junk',
    network: 'Awin',
    envKey: 'AFFILIATE_LOADUP_URL',
    subIdParam: 'clickref',
    defaultUrl: 'https://goloadup.com/services/junk-removal/',
    ctaLabel: 'Get Instant Junk Pricing',
    badge: 'Upfront pricing',
    blurb: 'Skip the dumpster — full-service pickup with guaranteed upfront pricing.',
  },
  gotjunk: {
    id: 'gotjunk',
    name: '1-800-GOT-JUNK?',
    publicTitle: 'Full-Service Junk Hauling',
    category: 'junk',
    network: 'CJ Affiliate',
    envKey: 'AFFILIATE_GOTJUNK_URL',
    subIdParam: 'sid',
    defaultUrl: 'https://www.1800gotjunk.com/en-us/what-we-take/items/dumpster-alternative',
    ctaLabel: 'Get Full-Service Hauling Quote',
    badge: 'Full-service crew',
    blurb: 'A local crew loads and hauls everything away — often same day.',
  },
  garvee: {
    id: 'garvee',
    name: 'GARVEE',
    publicTitle: 'DIY Hauling & Demo Gear',
    category: 'gear',
    network: 'CJ Affiliate',
    envKey: 'AFFILIATE_GARVEE_URL',
    subIdParam: 'sid',
    defaultUrl: GARVEE_EVERGREEN_CJ_URL,
    ctaLabel: 'Shop Hauling & Demo Gear',
    badge: 'DIY hauling gear',
    blurb:
      'Speed up loading and teardown with tow-behind dump trailers, 1,200 lb dump carts, demolition jackhammers, mesh dumpster tarps, and stair-climbing hand trucks.',
  },
};

export const PARTNER_ORDER: readonly AffiliatePartnerId[] = [
  'thumbtack',
  'angi',
  'bark',
  'loadup',
  'gotjunk',
  'garvee',
];

export type AffiliateClickContext = {
  src?: string;
  cat?: string;
  city?: string;
  state?: string;
  citySlug?: string;
  stateSlug?: string;
  zip?: string;
  size?: string;
  slug?: string;
  from?: string;
};

export type PublicPartnerInfo = {
  id: AffiliatePartnerId;
  name: string;
  publicTitle: string;
  category: AffiliateCategory;
  network: string;
  ctaLabel: string;
  badge: string;
  blurb: string;
  configured: boolean;
};

export type PublicCallInfo = {
  phone: string;
  displayPhone: string;
  label: string;
  hours: string;
  partner: string;
};

export type PublicMonetizationConfig = {
  call: PublicCallInfo | null;
  dumpsterPartners: PublicPartnerInfo[];
  junkPartners: PublicPartnerInfo[];
  usingFallbackDefaults: boolean;
  /** True when Angi CJ is configured and contextual home-project pro cross-sells should render. */
  projectCrossSellEnabled: boolean;
  /** True when GARVEE CJ is configured and DIY hauling gear callouts should render. */
  gearCrossSellEnabled: boolean;
};

export type PartnerEnvStatusRow = {
  id: AffiliatePartnerId;
  name: string;
  category: AffiliateCategory;
  network: string;
  envKey: AffiliateEnvKey;
  configured: boolean;
};

export function isAffiliatePartnerId(id: string): id is AffiliatePartnerId {
  return Object.prototype.hasOwnProperty.call(PARTNER_CATALOG, id);
}

function cleanSubIdSegment(value: string | undefined): string {
  if (!value) return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildSubId(ctx: {
  src?: string;
  cat?: string;
  state?: string;
  city?: string;
  size?: string;
  slug?: string;
}): string {
  const catSegment =
    ctx.cat && ctx.cat.trim().toLowerCase() !== 'waste' ? cleanSubIdSegment(ctx.cat) : '';

  const parts = [
    cleanSubIdSegment(ctx.src),
    catSegment,
    cleanSubIdSegment(ctx.state),
    cleanSubIdSegment(ctx.city || ctx.slug),
    ctx.size ? cleanSubIdSegment(`${ctx.size}yd`) : '',
  ].filter(Boolean);

  if (parts.length === 0) return '';
  return parts.join('_').slice(0, 64).replace(/[_-]+$/, '');
}

function interpolateTemplate(
  rawTemplate: string,
  ctx: AffiliateClickContext,
  subId: string,
): string {
  const replacements: Record<string, string> = {
    city: encodeURIComponent(ctx.city?.trim() ?? ''),
    state: encodeURIComponent(ctx.state?.trim() ?? ''),
    cityslug: encodeURIComponent(ctx.citySlug?.trim() ?? ''),
    stateslug: encodeURIComponent(ctx.stateSlug?.trim() ?? ''),
    zip: encodeURIComponent(ctx.zip?.trim() ?? ''),
    size: encodeURIComponent(ctx.size?.trim() ?? ''),
    subid: encodeURIComponent(subId),
  };

  return rawTemplate.replace(
    /\{(city|state|citySlug|stateSlug|zip|size|subid)\}/gi,
    (_match, key: string) => replacements[key.toLowerCase()] ?? '',
  );
}

function appendSubIdToUrl(
  targetUrl: string,
  subIdParam: string,
  subId: string,
  hadSubIdPlaceholder: boolean,
): string {
  const parsed = new URL(targetUrl);
  if (subId && !hadSubIdPlaceholder && !parsed.searchParams.has(subIdParam)) {
    const hasRedirectUrlParam = [...parsed.searchParams.keys()].some(
      (k) => k.toLowerCase() === 'url',
    );
    if (hasRedirectUrlParam) {
      const rebuilt = new URLSearchParams();
      rebuilt.set(subIdParam, subId);
      for (const [k, v] of parsed.searchParams.entries()) {
        rebuilt.append(k, v);
      }
      parsed.search = rebuilt.toString();
    } else {
      parsed.searchParams.set(subIdParam, subId);
    }
  }
  return parsed.toString();
}

export type PartnerRedirectResult = {
  url: string;
  configured: boolean;
  subId: string;
  category?: AngiCategoryId | GarveeProductId;
  linkId?: string;
};

export function buildPartnerTargetUrl(
  id: AffiliatePartnerId,
  envMap: AffiliateEnv,
  ctx: AffiliateClickContext = {},
): PartnerRedirectResult {
  const partner = PARTNER_CATALOG[id];
  const requestedAngiCat = id === 'angi' ? resolveAngiCategoryId(ctx.cat) : undefined;
  const normalizedCat = ctx.cat?.trim().toLowerCase();
  const requestedGarveeProduct =
    id === 'garvee' && isGarveeProductId(normalizedCat) ? normalizedCat : undefined;
  const subId = buildSubId({
    src: ctx.src,
    cat: requestedAngiCat ?? requestedGarveeProduct,
    state: ctx.state,
    city: ctx.city,
    size: ctx.size,
    slug: ctx.slug,
  });
  const raw = envMap[partner.envKey]?.trim();

  if (raw) {
    const hadSubIdPlaceholder = /\{subid\}/i.test(raw);
    const interpolated = interpolateTemplate(raw, ctx, subId);
    if (isSafeHttpUrl(interpolated)) {
      if (id === 'angi' && requestedAngiCat && requestedAngiCat !== 'waste') {
        const entry = ANGI_CATEGORY_CATALOG[requestedAngiCat];
        return {
          url: appendSubIdToUrl(entry.clickUrl, partner.subIdParam, subId, false),
          configured: true,
          subId,
          category: requestedAngiCat,
          linkId: entry.cjLinkId,
        };
      }

      if (id === 'garvee' && requestedGarveeProduct) {
        const product = GARVEE_PRODUCTS[requestedGarveeProduct];
        return {
          url: appendSubIdToUrl(product.clickUrl, partner.subIdParam, subId, false),
          configured: true,
          subId,
          category: requestedGarveeProduct,
          linkId: product.cjLinkId,
        };
      }

      const finalUrl = appendSubIdToUrl(
        interpolated,
        partner.subIdParam,
        subId,
        hadSubIdPlaceholder,
      );
      const linkId =
        id === 'angi' || id === 'garvee' ? (extractCjLinkId(finalUrl) ?? undefined) : undefined;
      return {
        url: finalUrl,
        configured: true,
        subId,
        ...(id === 'angi' ? { category: 'waste' as const } : {}),
        ...(linkId ? { linkId } : {}),
      };
    }
  }

  if (id === 'garvee') {
    const fallbackBase = requestedGarveeProduct
      ? GARVEE_PRODUCTS[requestedGarveeProduct].clickUrl
      : partner.defaultUrl;
    const fallbackUrl = appendSubIdToUrl(fallbackBase, partner.subIdParam, subId, false);
    const fallbackLinkId = requestedGarveeProduct
      ? GARVEE_PRODUCTS[requestedGarveeProduct].cjLinkId
      : (extractCjLinkId(fallbackUrl) ?? undefined);
    return {
      url: fallbackUrl,
      configured: false,
      subId,
      ...(requestedGarveeProduct ? { category: requestedGarveeProduct } : {}),
      ...(fallbackLinkId ? { linkId: fallbackLinkId } : {}),
    };
  }

  return {
    url: partner.defaultUrl,
    configured: false,
    subId,
  };
}

export function normalizePhoneHref(
  raw: string | undefined,
): { tel: string; display: string } | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;

  const tel = digits.length === 10 ? `+1${digits}` : `+${digits}`;
  const display = formatPhone(digits);
  return { tel, display };
}

function toPublicPartner(entry: PartnerCatalogEntry, configured: boolean): PublicPartnerInfo {
  return {
    id: entry.id,
    name: entry.name,
    publicTitle: entry.publicTitle,
    category: entry.category,
    network: entry.network,
    ctaLabel: entry.ctaLabel,
    badge: entry.badge,
    blurb: entry.blurb,
    configured,
  };
}

function isPartnerConfigured(entry: PartnerCatalogEntry, envMap: AffiliateEnv): boolean {
  const raw = envMap[entry.envKey]?.trim();
  if (!raw) return false;
  const interpolated = interpolateTemplate(raw, {}, '');
  return isSafeHttpUrl(interpolated);
}

export function resolvePublicMonetization(envMap: AffiliateEnv): PublicMonetizationConfig {
  const phoneInfo = normalizePhoneHref(envMap.PAY_PER_CALL_PHONE);
  const call: PublicCallInfo | null = phoneInfo
    ? {
        phone: phoneInfo.tel,
        displayPhone: phoneInfo.display,
        label: envMap.PAY_PER_CALL_LABEL?.trim() || 'Call for Instant Quotes',
        hours: envMap.PAY_PER_CALL_HOURS?.trim() || 'Local dumpster availability & fast pricing',
        partner: envMap.PAY_PER_CALL_PARTNER?.trim() || 'pay_per_call',
      }
    : null;

  const configuredDumpster: PublicPartnerInfo[] = [];
  const configuredJunk: PublicPartnerInfo[] = [];

  for (const id of PARTNER_ORDER) {
    const entry = PARTNER_CATALOG[id];
    if (!isPartnerConfigured(entry, envMap)) continue;
    const item = toPublicPartner(entry, true);
    if (entry.category === 'dumpster') {
      configuredDumpster.push(item);
    } else if (entry.category === 'junk') {
      configuredJunk.push(item);
    }
  }

  const angiConfigured = isPartnerConfigured(PARTNER_CATALOG.angi, envMap);
  const garveeConfigured = isPartnerConfigured(PARTNER_CATALOG.garvee, envMap);

  let dumpsterPartners: PublicPartnerInfo[];
  let usingFallbackDefaults = false;

  if (configuredDumpster.length > 0) {
    dumpsterPartners = configuredDumpster;
  } else if (call) {
    dumpsterPartners = [];
  } else {
    dumpsterPartners = [
      toPublicPartner(PARTNER_CATALOG.thumbtack, false),
      toPublicPartner(PARTNER_CATALOG.angi, false),
    ];
    usingFallbackDefaults = true;
  }

  let junkPartners: PublicPartnerInfo[];
  if (configuredJunk.length > 0) {
    junkPartners = configuredJunk;
  } else if (angiConfigured) {
    // Angi's Waste Material Removal funnel also matches local junk-removal haulers, so keep
    // JunkRemovalCallout live and monetized until dedicated junk partners (LoadUp / GOT-JUNK) are added.
    junkPartners = [
      {
        id: 'angi',
        name: PARTNER_CATALOG.angi.name,
        publicTitle: 'Compare Local Junk Haulers',
        category: 'junk',
        network: PARTNER_CATALOG.angi.network,
        ctaLabel: 'Compare Junk Removal Quotes',
        badge: 'Full-service pickup',
        blurb: 'Match with prescreened local waste & junk removal pros for small cleanouts.',
        configured: true,
      },
    ];
  } else if (usingFallbackDefaults) {
    junkPartners = [toPublicPartner(PARTNER_CATALOG.loadup, false)];
  } else {
    junkPartners = [];
  }

  return {
    call,
    dumpsterPartners,
    junkPartners,
    usingFallbackDefaults,
    projectCrossSellEnabled: angiConfigured,
    gearCrossSellEnabled: garveeConfigured,
  };
}

export function buildPartnerGoPath(
  partnerId: AffiliatePartnerId,
  ctx: AffiliateClickContext = {},
): string {
  const params = new URLSearchParams();
  const entries: Array<[keyof AffiliateClickContext, string | undefined]> = [
    ['src', ctx.src],
    ['cat', ctx.cat],
    ['city', ctx.city],
    ['state', ctx.state],
    ['citySlug', ctx.citySlug],
    ['stateSlug', ctx.stateSlug],
    ['zip', ctx.zip],
    ['size', ctx.size],
    ['slug', ctx.slug],
    ['from', ctx.from],
  ];

  for (const [k, v] of entries) {
    const trimmed = v?.trim();
    if (trimmed) params.set(k, trimmed);
  }

  const qs = params.toString();
  return qs ? `/go/${partnerId}?${qs}` : `/go/${partnerId}`;
}

export function getPartnerEnvStatus(envMap: AffiliateEnv): PartnerEnvStatusRow[] {
  return PARTNER_ORDER.map((id) => {
    const entry = PARTNER_CATALOG[id];
    return {
      id: entry.id,
      name: entry.name,
      category: entry.category,
      network: entry.network,
      envKey: entry.envKey,
      configured: isPartnerConfigured(entry, envMap),
    };
  });
}
