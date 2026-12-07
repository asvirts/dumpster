import { createServerFn } from '@tanstack/react-start';
import { getPublicMonetization } from '../lib/affiliates.server';
import { siteUrl } from '../lib/site';

export const getAppConfig = createServerFn({ method: 'GET' }).handler(async () => {
  return {
    siteUrl: siteUrl(),
    monetization: getPublicMonetization(),
  };
});
