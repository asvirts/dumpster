import handler from '@tanstack/react-start/server-entry';
import { env } from 'cloudflare:workers';
import { matchIndexNowKeyFileRequest } from './lib/indexnow';
import { leadEnv } from './lib/leads/http';
import { runLeadJob } from './lib/leads/store';

export default {
  async fetch(request: Request): Promise<Response> {
    const keyResponse = matchIndexNowKeyFileRequest(request, env.INDEXNOW_KEY);
    if (keyResponse) return keyResponse;
    return handler.fetch(request);
  },

  /** Hourly (wrangler.jsonc): offer unsold leads to more operators, or close them. */
  async scheduled(): Promise<void> {
    console.log('[leads] job', JSON.stringify(await runLeadJob(env.DB, leadEnv())));
  },
};
