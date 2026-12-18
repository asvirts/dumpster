import handler from '@tanstack/react-start/server-entry';
import { env } from 'cloudflare:workers';
import { matchIndexNowKeyFileRequest } from './lib/indexnow';

export default {
  async fetch(request: Request): Promise<Response> {
    const keyResponse = matchIndexNowKeyFileRequest(request, env.INDEXNOW_KEY);
    if (keyResponse) return keyResponse;
    return handler.fetch(request);
  },
};
