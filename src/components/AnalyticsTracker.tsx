import { useEffect, useRef } from 'react';
import { useRouterState } from '@tanstack/react-router';
import {
  configurePostHog,
  installAffiliateClickTracker,
  trackPageView,
  type PostHogConfig,
} from '../lib/analytics';

export function AnalyticsTracker({ config }: { config?: PostHogConfig }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const lastTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    configurePostHog(config);
    return installAffiliateClickTracker();
  }, [config?.token, config?.host]);

  useEffect(() => {
    configurePostHog(config);
    const key = `${pathname}${searchStr}`;
    if (lastTrackedRef.current === key) return;
    lastTrackedRef.current = key;
    trackPageView(pathname);
  }, [pathname, searchStr, config?.token, config?.host]);

  return null;
}
