import { useEffect, useRef } from 'react';
import { useRouterState } from '@tanstack/react-router';
import {
  captureAttribution,
  configureGa,
  configureMicrosoftUet,
  installAffiliateClickTracker,
  isExcludedPath,
  loadGa,
  loadMicrosoftUet,
  trackEvent,
  trackPageView,
} from '../lib/analytics';
import { installGoClickHandoff } from '../lib/go-click';
import { installEngagement } from '../lib/engagement';

export function AnalyticsTracker({
  gaMeasurementId,
  uetId,
}: {
  gaMeasurementId?: string | null;
  uetId?: string | null;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // The page on screen, which lags behind the address while the next page loads.
  const shownPath = useRouterState({
    select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname,
  });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const lastTrackedRef = useRef<string | null>(null);

  useEffect(() => installGoClickHandoff(), []);

  useEffect(() => {
    configureGa(gaMeasurementId);
    configureMicrosoftUet(uetId);
    loadGa();
    loadMicrosoftUet();
    return installAffiliateClickTracker();
  }, [gaMeasurementId, uetId]);

  useEffect(() => {
    configureGa(gaMeasurementId);
    configureMicrosoftUet(uetId);
    captureAttribution(searchStr);
    loadMicrosoftUet();
    const key = `${pathname}${searchStr}`;
    if (lastTrackedRef.current === key) return;
    lastTrackedRef.current = key;
    trackPageView(pathname);
  }, [pathname, searchStr, gaMeasurementId, uetId]);

  useEffect(() => {
    if (isExcludedPath(shownPath)) return;
    return installEngagement(trackEvent);
  }, [shownPath]);

  return null;
}
