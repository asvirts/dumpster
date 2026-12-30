/**
 * Conversion signals for PostHog, the same on every site.
 *
 * Page views and partner clicks alone can't say why a visit earned nothing. This adds
 * the steps in between: was it a person, did they see an offer, where did they go instead.
 * Events wait until the visitor moves, taps, scrolls or types, so bots that only load
 * the page don't count. Nothing here reads what a visitor types.
 */
export type EngagementEvent =
  | 'visit_engaged'
  | 'offer_viewed'
  | 'contact_click'
  | 'outbound_click'
  | 'form_field_invalid'
  | 'page_error'
  | 'page_engagement'
  | '$rageclick';

export type EngagementTrack = (
  event: EngagementEvent,
  properties: Record<string, string | number | undefined>,
) => unknown;

type EventProperties = Parameters<EngagementTrack>[1];

export interface OfferLink {
  partner: string;
  placement: string;
}

interface LinkInfo {
  href: string;
  rel?: string | null;
  data?: Record<string, string | undefined>;
}

const OFFER_VISIBLE_MS = 1000;
const MAX_WAITING_EVENTS = 20;
const MAX_ERRORS_PER_PAGE = 3;
const AMAZON_HOSTS = new Set(['amazon.com', 'www.amazon.com']);
// Repeat taps on these are normal use, not frustration.
const STEPPER_LABEL_RE =
  /^[+\-−–<>‹›«»]$|\b(add|remove|more|less|fewer|increase|decrease|next|previous|prev|plus|minus)\b/i;

/** The partner and placement of a paid link, or null for any other link. */
export function describeOffer(link: LinkInfo, pageUrl: string): OfferLink | null {
  let page: URL;
  let url: URL;
  try {
    page = new URL(pageUrl);
    url = new URL(link.href, page);
  } catch {
    return null;
  }
  const data = link.data ?? {};
  const labelled = data.affiliatePlacement || data.amazonPlacement || data.offerId;

  if (url.origin === page.origin) {
    if (!url.pathname.startsWith('/go/')) return null;
    const partner = url.pathname.split('/')[2]?.toLowerCase();
    if (!partner) return null;
    const params = url.searchParams;
    return {
      partner,
      placement:
        labelled || params.get('placement') || params.get('src') || params.get('sid') || 'direct',
    };
  }

  const host = url.hostname.toLowerCase();
  if (AMAZON_HOSTS.has(host) && url.searchParams.has('tag')) {
    return { partner: 'amazon', placement: labelled || 'direct' };
  }
  if (/\bsponsored\b/i.test(link.rel ?? '')) {
    return { partner: data.affiliatePartner || host, placement: labelled || 'direct' };
  }
  return null;
}

/** A tap on a phone, text or email link, or a link that leaves the site and pays nothing. */
export function describeExit(
  link: LinkInfo,
  pageUrl: string,
): { event: 'contact_click' | 'outbound_click'; properties: EventProperties } | null {
  let page: URL;
  let url: URL;
  try {
    page = new URL(pageUrl);
    url = new URL(link.href, page);
  } catch {
    return null;
  }
  const method = { 'tel:': 'phone', 'sms:': 'text', 'mailto:': 'email' }[url.protocol];
  // The number or address itself is left out.
  if (method) return { event: 'contact_click', properties: { method } };
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.hostname === page.hostname || describeOffer(link, pageUrl)) return null;
  return {
    event: 'outbound_click',
    properties: { destination_host: url.hostname.toLowerCase().replace(/^www\./, '') },
  };
}

function linkInfo(anchor: HTMLAnchorElement): LinkInfo {
  return { href: anchor.href, rel: anchor.rel, data: { ...anchor.dataset } };
}

function closestElement(target: EventTarget | null, selector: string): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>(selector) : null;
}

/**
 * Starts tracking the current page. Call the returned function when the page changes.
 * Don't call it on pages whose address is private: the path is part of every event.
 */
export function installEngagement(track: EngagementTrack): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => undefined;

  const path = window.location.pathname;
  const startedAt = Date.now();
  const controller = new AbortController();
  const listen = { capture: true, passive: true, signal: controller.signal } as const;

  let engaged = false;
  let finished = false;
  let waiting: Array<[EngagementEvent, EventProperties]> = [];
  let maxScroll = 0;
  let offersSeen = 0;
  let offersClicked = 0;
  let errors = 0;

  const send = (event: EngagementEvent, properties: EventProperties) => {
    const full = { ...properties, source_path: path, $pathname: path };
    if (engaged) track(event, full);
    else if (waiting.length < MAX_WAITING_EVENTS) waiting.push([event, full]);
  };

  const onHumanInput = (event: Event) => {
    if (engaged || !event.isTrusted) return;
    // Browsers can report a resting mouse once the page loads.
    if (event instanceof PointerEvent && event.type === 'pointermove') {
      if (!event.movementX && !event.movementY) return;
    }
    engaged = true;
    send('visit_engaged', {
      signal: event.type,
      seconds_to_engage: Math.round((Date.now() - startedAt) / 1000),
    });
    const queued = waiting;
    waiting = [];
    for (const [name, properties] of queued) track(name, properties);
  };
  for (const type of ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown']) {
    window.addEventListener(type, onHumanInput, listen);
  }

  const onScroll = () => {
    const height = document.documentElement.scrollHeight;
    if (height <= 0) return;
    const seen = ((window.scrollY + window.innerHeight) / height) * 100;
    maxScroll = Math.max(maxScroll, Math.min(100, Math.round(seen)));
  };
  onScroll();
  window.addEventListener('scroll', onScroll, listen);

  // Offers: one event per partner and placement on a page, after a second on screen.
  const reported = new Set<string>();
  const watched = new Set<Element>();
  const timers = new Map<Element, ReturnType<typeof setTimeout>>();
  const observer =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const anchor = entry.target as HTMLAnchorElement;
              clearTimeout(timers.get(anchor));
              timers.delete(anchor);
              if (!entry.isIntersecting) continue;
              timers.set(
                anchor,
                setTimeout(() => {
                  observer?.unobserve(anchor);
                  if (document.visibilityState === 'hidden') return;
                  const offer = describeOffer(linkInfo(anchor), window.location.href);
                  if (!offer) return;
                  const key = `${offer.partner}|${offer.placement}`;
                  if (reported.has(key)) return;
                  reported.add(key);
                  offersSeen += 1;
                  send('offer_viewed', { ...offer });
                }, OFFER_VISIBLE_MS),
              );
            }
          },
          { threshold: 0.5 },
        )
      : null;
  const watchOffers = () => {
    for (const anchor of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (watched.has(anchor)) continue;
      watched.add(anchor);
      if (describeOffer(linkInfo(anchor), window.location.href)) observer?.observe(anchor);
    }
  };
  watchOffers();
  let scan: ReturnType<typeof setTimeout> | undefined;
  const mutations = new MutationObserver(() => {
    clearTimeout(scan);
    scan = setTimeout(watchOffers, 300);
  });
  mutations.observe(document.body, { childList: true, subtree: true });

  let taps: Array<{ x: number; y: number; at: number }> = [];
  const onClick = (event: MouseEvent) => {
    if (!event.isTrusted || (event.type === 'auxclick' && event.button !== 1)) return;
    const anchor = closestElement(event.target, 'a[href]') as HTMLAnchorElement | null;
    if (anchor) {
      const link = linkInfo(anchor);
      if (describeOffer(link, window.location.href)) offersClicked += 1;
      const exit = describeExit(link, window.location.href);
      if (exit) send(exit.event, exit.properties);
    }

    const at = Date.now();
    const near = (tap: { x: number; y: number }) =>
      Math.abs(tap.x - event.clientX) < 30 && Math.abs(tap.y - event.clientY) < 30;
    taps = [
      ...taps.filter((tap) => at - tap.at < 1000 && near(tap)),
      { x: event.clientX, y: event.clientY, at },
    ];
    if (taps.length < 3) return;
    taps = [];
    if (closestElement(event.target, 'input, select, textarea, label')) return;
    const control = closestElement(event.target, 'button, a, [role="button"], summary');
    const label = (control?.getAttribute('aria-label') || control?.textContent || '').trim();
    if (STEPPER_LABEL_RE.test(label)) return;
    send('$rageclick', {
      element: control?.tagName.toLowerCase() ?? 'page',
      element_label: label.slice(0, 60) || undefined,
    });
  };
  document.addEventListener('click', onClick, listen);
  document.addEventListener('auxclick', onClick, listen);

  // Which box stops people sending a form. The value is never read.
  const invalidFields = new Set<string>();
  document.addEventListener(
    'invalid',
    (event) => {
      const field = event.target as HTMLInputElement | null;
      const name = field?.name || field?.id;
      if (!name || invalidFields.has(name)) return;
      invalidFields.add(name);
      send('form_field_invalid', { field: name, form: field?.form?.id || undefined });
    },
    listen,
  );

  const sendError = (kind: string, message: string, file?: string, line?: number) => {
    if (errors >= MAX_ERRORS_PER_PAGE || /^Script error|ResizeObserver loop/i.test(message)) return;
    errors += 1;
    send('page_error', { kind, message: message.slice(0, 200), file, line });
  };
  window.addEventListener(
    'error',
    (event) => {
      // Ad and partner scripts throw their own errors; only this site's matter.
      if (!event.message || !event.filename?.startsWith(window.location.origin)) return;
      sendError('error', event.message, new URL(event.filename).pathname, event.lineno);
    },
    listen,
  );
  window.addEventListener(
    'unhandledrejection',
    (event) => {
      const reason: unknown = event.reason;
      if (!(reason instanceof Error) || !reason.stack?.includes(window.location.origin)) return;
      sendError('promise', `${reason.name}: ${reason.message}`);
    },
    listen,
  );

  const finish = () => {
    if (finished || !engaged) return;
    finished = true;
    send('page_engagement', {
      seconds_on_page: Math.round((Date.now() - startedAt) / 1000),
      max_scroll_percent: maxScroll,
      offers_seen: offersSeen,
      offers_clicked: offersClicked,
    });
  };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'hidden') finish();
    },
    listen,
  );
  window.addEventListener('pagehide', finish, listen);

  return () => {
    finish();
    controller.abort();
    observer?.disconnect();
    mutations.disconnect();
    clearTimeout(scan);
    for (const timer of timers.values()) clearTimeout(timer);
  };
}
