import { env } from 'cloudflare:workers';

export function siteUrl(): string {
  return (
    (env as { PUBLIC_SITE_URL?: string }).PUBLIC_SITE_URL?.replace(/\/$/, '') ||
    'https://findadumpster.net'
  );
}
