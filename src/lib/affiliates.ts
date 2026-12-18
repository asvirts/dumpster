import {
  ANGI_CATEGORY_CATALOG,
  extractCjLinkId,
  isAngiCategoryId,
  type AngiCategoryId,
} from './angi-links';
import { formatPhone } from './geo';
import { isSafeHttpUrl } from './urls';

export type AffiliatePartnerId = 'thumbtack' | 'angi' | 'bark' | 'loadup' | 'gotjunk';
export type AffiliateCategory = 'dumpster' | 'junk';

export type AffiliateEnvKey =
  | 'AFFILIATE_THUMBTACK_URL'
  | 'AFFILIATE_ANGI_URL'
  | 'AFFILIATE_BARK_URL'
  | 'AFFILIATE_LOADUP_URL'
  | 'AFFILIATE_GOTJUNK_URL';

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
};

export const PARTNER_ORDER: readonly AffiliatePartnerId[] = [
  'thumbtack',
  'angi',
  'bark',
  'loadup',
  'gotjunk',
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
  category?: AngiCategoryId;
  linkId?: string;
};

export function buildPartnerTargetUrl(
  id: AffiliatePartnerId,
  envMap: AffiliateEnv,
  ctx: AffiliateClickContext = {},
): PartnerRedirectResult {
  const partner = PARTNER_CATALOG[id];
  const requestedCat =
    id === 'angi' && isAngiCategoryId(ctx.cat?.trim().toLowerCase())
      ? (ctx.cat!.trim().toLowerCase() as AngiCategoryId)
      : undefined;
  const subId = buildSubId({
    src: ctx.src,
    cat: requestedCat,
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
      if (id === 'angi' && requestedCat && requestedCat !== 'waste') {
        const entry = ANGI_CATEGORY_CATALOG[requestedCat];
        return {
          url: appendSubIdToUrl(entry.clickUrl, partner.subIdParam, subId, false),
          configured: true,
          subId,
          category: requestedCat,
          linkId: entry.cjLinkId,
        };
      }

      const finalUrl = appendSubIdToUrl(
        interpolated,
        partner.subIdParam,
        subId,
        hadSubIdPlaceholder,
      );
      const linkId = id === 'angi' ? (extractCjLinkId(finalUrl) ?? undefined) : undefined;
      return {
        url: finalUrl,
        configured: true,
        subId,
        ...(id === 'angi' ? { category: 'waste' as const } : {}),
        ...(linkId ? { linkId } : {}),
      };
    }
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
    } else {
      configuredJunk.push(item);
    }
  }

  const angiConfigured = isPartnerConfigured(PARTNER_CATALOG.angi, envMap);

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
