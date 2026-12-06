import { env } from 'cloudflare:workers';
import { createServerFn } from '@tanstack/react-start';
import { siteUrl } from '../lib/leads';
import { turnstileSiteKey } from '../lib/turnstile';

export const getAppConfig = createServerFn({ method: 'GET' }).handler(async () => {
  const clerkPublishableKey =
    env.VITE_CLERK_PUBLISHABLE_KEY?.trim() ||
    env.PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ||
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim() ||
    '';

  return {
    siteUrl: siteUrl(),
    turnstileSiteKey: turnstileSiteKey(),
    clerkPublishableKey,
  };
});
