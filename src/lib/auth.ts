import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

/**
 * Read the authenticated user from the trusted Remote-User header set by
 * Authelia (or any other trusted-header SSO reverse proxy).
 *
 * The header is only trusted if `TRUST_PROXY_AUTH=1` is set in the environment,
 * so a misconfigured deploy without a reverse proxy won't accidentally grant
 * access to anyone claiming a username.
 */
export function getCurrentUser(): string | null {
  if (process.env.TRUST_PROXY_AUTH !== '1') {
    // Dev mode without a reverse proxy: single-user fallback.
    return process.env.DEV_USER || 'dev';
  }
  const h = headers();
  const candidates = [
    h.get('remote-user'),
    h.get('Remote-User'),
    h.get('REMOTE-USER'),
    h.get('x-remote-user'),
    h.get('X-Remote-User'),
  ];
  for (const c of candidates) {
    if (c) {
      const v = c.trim();
      if (v && /^[A-Za-z0-9_.\-@]{1,64}$/.test(v)) return v;
    }
  }
  return null;
}

export function requireUser(): string {
  const u = getCurrentUser();
  if (!u) {
    throw new HttpError(401, 'unauthenticated');
  }
  return u;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function errorResponse(err: unknown): NextResponse {
  if (err instanceof HttpError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof Error && err.message === 'Todo not found') {
    // getTodo/updateTodo/deleteTodo throw a plain Error for missing rows —
    // map to 404 (also used for cross-owner access: never reveal existence).
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  const msg = err instanceof Error ? err.message : 'internal_error';
  return NextResponse.json({ error: msg }, { status: 500 });
}
