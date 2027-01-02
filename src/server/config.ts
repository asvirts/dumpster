import { env } from 'cloudflare:workers';
import { createServerFn } from '@tanstack/react-start';
import { getPublicMonetization } from '../lib/affiliates.server';
import { siteUrl } from '../lib/site';

function readStringEnv(key: string): string | null {
  const record = env as unknown as Record<string, unknown>;
  const runtimeVal = record[key];
  if (typeof runtimeVal === 'string' && runtimeVal.trim().length > 0) {
    return runtimeVal.trim();
  }
  return null;
}

export const getAppConfig = createServerFn({ method: 'GET' }).handler(async () => {
  const gaMeasurementId = readStringEnv('PUBLIC_GA_MEASUREMENT_ID');
  const uetId = readStringEnv('MICROSOFT_UET_ID');

  return {
    siteUrl: siteUrl(),
    monetization: getPublicMonetization(),
    gaMeasurementId,
    uetId,
  };
});
