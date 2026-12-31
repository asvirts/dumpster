import { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT, ADSENSE_DISPLAY_SLOT } from '../lib/constants';

export function AdUnit({
  slotKey,
  slot = ADSENSE_DISPLAY_SLOT,
  className = '',
}: {
  slotKey: string;
  slot?: string;
  className?: string;
}) {
  const insRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    const ins = insRef.current;
    if (!ins || ins.dataset.adsbygoogleStatus) return;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* Ad blockers / missing script */
    }
  }, [slotKey, slot]);

  return (
    <aside
      aria-label="Advertisement"
      data-nosnippet=""
      className={`border-2 border-charcoal-200 bg-surface p-3 text-center ${className}`}
    >
      <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
        Advertisement
      </p>
      <div className="min-h-[100px] overflow-hidden">
        <ins
          key={`${slotKey}-${slot}`}
          ref={insRef}
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
