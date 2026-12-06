import { createServerFn } from '@tanstack/react-start';
import { siteUrl } from '../lib/leads';
import { turnstileSiteKey } from '../lib/turnstile';

export const getAppConfig = createServerFn({ method: 'GET' }).handler(async () => {
  return {
    siteUrl: siteUrl(),
    turnstileSiteKey: turnstileSiteKey(),
  };
});
