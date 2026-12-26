import { env } from 'cloudflare:workers';
import {
  buildPartnerTargetUrl,
  getPartnerEnvStatus,
  normalizePhoneHref,
  resolvePublicMonetization,
  type AffiliateClickContext,
  type AffiliateEnv,
  type AffiliatePartnerId,
  type PartnerEnvStatusRow,
  type PartnerRedirectResult,
  type PublicMonetizationConfig,
} from './affiliates';

function readWorkerEnv(): AffiliateEnv {
  return env as unknown as AffiliateEnv;
}

export function getPublicMonetization(): PublicMonetizationConfig {
  return resolvePublicMonetization(readWorkerEnv());
}

export function resolvePartnerRedirect(
  id: AffiliatePartnerId,
  ctx: AffiliateClickContext = {},
): PartnerRedirectResult {
  return buildPartnerTargetUrl(id, readWorkerEnv(), ctx);
}

export function getServerPartnerEnvStatus(): {
  partners: PartnerEnvStatusRow[];
  callConfigured: boolean;
  callDisplayPhone: string | null;
  callPartner: string | null;
  amazonConfigured: boolean;
  amazonTag: string | null;
  usingFallbackDefaults: boolean;
} {
  const e = readWorkerEnv();
  const phone = normalizePhoneHref(e.PAY_PER_CALL_PHONE);
  const pub = resolvePublicMonetization(e);
  return {
    partners: getPartnerEnvStatus(e),
    callConfigured: !!phone,
    callDisplayPhone: phone?.display ?? null,
    callPartner: phone ? (e.PAY_PER_CALL_PARTNER?.trim() || 'pay_per_call') : null,
    amazonConfigured: pub.amazonGearEnabled,
    amazonTag: pub.amazonTag,
    usingFallbackDefaults: pub.usingFallbackDefaults,
  };
}
