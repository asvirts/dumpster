import { useEffect, useRef } from 'react';
import { useRouterState } from '@tanstack/react-router';
import {
  captureAttribution,
  configureMicrosoftUet,
  configurePostHog,
  installAffiliateClickTracker,
  loadMicrosoftUet,
  trackPageView,
  type PostHogConfig,
} from '../lib/analytics';
import { installGoClickHandoff } from '../lib/go-click';

export function AnalyticsTracker({
  config,
  uetId,
}: {
  config?: PostHogConfig;
  uetId?: string | null;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const lastTrackedRef = useRef<string | null>(null);

  useEffect(() => installGoClickHandoff(), []);

  useEffect(() => {
    configurePostHog(config);
    configureMicrosoftUet(uetId);
    loadMicrosoftUet();
    return installAffiliateClickTracker();
  }, [config?.token, config?.host, uetId]);

  useEffect(() => {
    configurePostHog(config);
    configureMicrosoftUet(uetId);
    captureAttribution(searchStr);
    loadMicrosoftUet();
    const key = `${pathname}${searchStr}`;
    if (lastTrackedRef.current === key) return;
    lastTrackedRef.current = key;
    trackPageView(pathname);
  }, [pathname, searchStr, config?.token, config?.host, uetId]);

  return null;
}
