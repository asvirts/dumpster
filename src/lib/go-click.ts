/**
 * Sends real clicks on `/go/*` partner links as a same-origin form POST.
 *
 * Scrapers collect every `/go/` href on the site and open each one from rotating home
 * IPs with convincing browser headers, so a GET can never be trusted as a click. The
 * server answers GET with a confirmation page, and only a POST continues to the partner.
 * This keeps a visitor's click to one step. Without JavaScript, or when a link is opened
 * with a middle or modified click, the visitor gets the confirmation page instead.
 */
export function shouldPostGoClick(
  event: Pick<
    MouseEvent,
    'isTrusted' | 'defaultPrevented' | 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'
  >,
  href: string | null | undefined,
  pageUrl: string,
): boolean {
  if (!event.isTrusted || event.defaultPrevented || event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (!href) return false;
  try {
    const page = new URL(pageUrl);
    const url = new URL(href, page);
    return url.origin === page.origin && url.pathname.startsWith('/go/');
  } catch {
    return false;
  }
}

export function installGoClickHandoff(): () => void {
  if (typeof document === 'undefined') return () => undefined;

  const onClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    const anchor = target?.closest<HTMLAnchorElement>('a[href]');
    if (!anchor || !shouldPostGoClick(event, anchor.href, window.location.href)) return;

    event.preventDefault();
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = anchor.href;
    form.target = anchor.target;
    form.rel = anchor.rel;
    form.hidden = true;
    document.body.appendChild(form);
    form.submit();
    setTimeout(() => form.remove());
  };

  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
