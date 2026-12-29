/** Production host. Every other public host (www, workers.dev, preview URLs) redirects here. */
export const CANONICAL_HOST = 'findadumpster.net';

/** Case-sensitive or non-page prefixes excluded from path canonicalization. */
const EXCLUDED_PATH_PREFIXES = [
  '/admin',
  '/api',
  '/go',
  '/unlock',
  '/assets',
  '/_serverFn',
  '/_server',
  '/.vite',
];

function isAliasHost(hostname: string): boolean {
  return hostname === `www.${CANONICAL_HOST}` || hostname.endsWith('.workers.dev');
}

function hasFileExtension(pathname: string): boolean {
  const lastSegment = pathname.slice(pathname.lastIndexOf('/') + 1);
  return lastSegment.includes('.');
}

function isExcludedPath(pathname: string): boolean {
  if (hasFileExtension(pathname)) return true;
  const lower = pathname.toLowerCase();
  return EXCLUDED_PATH_PREFIXES.some((prefix) => {
    const p = prefix.toLowerCase();
    return lower === p || lower.startsWith(`${p}/`);
  });
}

/**
 * Where a page request should 301 to so every page has one URL: https, the canonical host, no
 * trailing slash, lowercase public paths. Returns null when the URL is already canonical.
 * Localhost keeps its host and scheme, so the path rules can be tried in development.
 * Only GET and HEAD redirect: form posts (page actions) keep working on any URL.
 */
export function canonicalRedirect(requestUrl: string, method: string): string | null {
  const upperMethod = method.toUpperCase();
  if (upperMethod !== 'GET' && upperMethod !== 'HEAD') return null;
  const url = new URL(requestUrl);
  const target = new URL(url.href);

  if (isAliasHost(url.hostname)) {
    target.protocol = 'https:';
    target.host = CANONICAL_HOST;
  } else if (url.hostname === CANONICAL_HOST && url.protocol === 'http:') {
    target.protocol = 'https:';
  }

  let path = target.pathname;
  if (!isExcludedPath(path)) {
    if (path.length > 1 && path.endsWith('/')) path = path.replace(/\/+$/, '') || '/';
    if (!isExcludedPath(path)) {
      path = path.toLowerCase();
    }
  }
  target.pathname = path;

  return target.href === url.href ? null : target.href;
}
