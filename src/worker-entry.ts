import handler from '@tanstack/react-start/server-entry';
import { runAutopilot, sendDailyDigest } from './lib/autopilot';
import { getDb } from './lib/db';

export default {
  fetch: handler.fetch,
  async scheduled(
    controller: ScheduledController,
    _env: Cloudflare.Env,
    ctx: ExecutionContext,
  ) {
    if (controller.cron === '0 14 * * *') {
      ctx.waitUntil(sendDailyDigest(getDb()).then(() => undefined));
    } else {
      ctx.waitUntil(runAutopilot(getDb()).then(() => undefined));
    }
  },
};
