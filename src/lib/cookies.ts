import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server';

/** The cookie operations src/lib needs, so it stays independent of the request framework. */
export interface CookieJar {
  get(name: string): string | undefined;
  set(
    name: string,
    value: string,
    opts: {
      path?: string;
      httpOnly?: boolean;
      sameSite?: 'lax' | 'strict' | 'none';
      secure?: boolean;
      maxAge?: number;
    },
  ): void;
  delete(name: string, opts?: { path?: string }): void;
}

function parseCookieHeader(header: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!header) return map;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      map.set(key, decodeURIComponent(val));
    } catch {
      map.set(key, val);
    }
  }
  return map;
}

function serializeCookie(
  name: string,
  value: string,
  opts: {
    path?: string;
    httpOnly?: boolean;
    sameSite?: 'lax' | 'strict' | 'none';
    secure?: boolean;
    maxAge?: number;
  },
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  if (opts.path) parts.push(`Path=${opts.path}`);
  if (opts.maxAge != null) parts.push(`Max-Age=${Math.floor(opts.maxAge)}`);
  if (opts.httpOnly) parts.push('HttpOnly');
  if (opts.secure) parts.push('Secure');
  if (opts.sameSite) {
    const map = { lax: 'Lax', strict: 'Strict', none: 'None' } as const;
    parts.push(`SameSite=${map[opts.sameSite]}`);
  }
  return parts.join('; ');
}

/** Cookie jar for raw Request/Response server route handlers (/auth/*, /api/session). */
export function createResponseCookieJar(request: Request): CookieJar & {
  apply(headers: Headers): void;
} {
  const incoming = parseCookieHeader(request.headers.get('cookie'));
  const outgoing: string[] = [];

  return {
    get(name) {
      return incoming.get(name);
    },
    set(name, value, opts) {
      incoming.set(name, value);
      outgoing.push(serializeCookie(name, value, opts));
    },
    delete(name, opts) {
      incoming.delete(name);
      outgoing.push(serializeCookie(name, '', { path: opts?.path ?? '/', maxAge: 0 }));
    },
    apply(headers) {
      for (const h of outgoing) {
        headers.append('Set-Cookie', h);
      }
    },
  };
}

/** Cookie jar over TanStack Start's active request context (for createServerFn). */
export function tanstackCookieJar(): CookieJar {
  return {
    get: (name) => getCookie(name),
    set: (name, value, opts) => setCookie(name, value, opts),
    delete: (name, opts) => deleteCookie(name, opts),
  };
}
