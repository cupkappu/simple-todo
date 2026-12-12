import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { ownerForToken } from './tokens';

/**
 * Read the authenticated user. Bearer requests are judged by token only;
 * requests with no Authorization header use the trusted proxy identity.
 *
 * 1. `Authorization: Bearer <AGENT_TOKEN>` — machine access (Offy). A valid
 *    token always resolves to the single fixed owner (`AGENT_OWNER`, then
 *    `LEGACY_OWNER`, then `cup`), so agent requests can never reach another
 *    user's rows. Presenting an Authorization header opts the request into
 *    bearer mode: a missing/mismatched token is a 401, never a silent fallback.
 * 2. `Authorization: Bearer <per-user token>` — a token a user generated via
 *    POST /api/tokens. It resolves to exactly that user, so every row it
 *    touches is scoped to the token's owner.
 * 3. Trusted `Remote-User` header from Authelia (or another trusted-header
 *    SSO proxy), unchanged. Only trusted when `TRUST_PROXY_AUTH=1`.
 *
 * Without `TRUST_PROXY_AUTH=1` (no proxy / local dev) requests without an
 * Authorization header keep the single-user fallback (`DEV_USER` || `dev`).
 */
export function getCurrentUser(): string | null {
  const h = headers();
  const authorization = h.get('authorization');
  if (authorization !== null) {
    return agentUserFromAuthHeader(authorization);
  }
  return proxyUser(h);
}

/**
 * Human identity only: ignores bearer tokens, so a personal token can never
 * generate, list, or revoke tokens (management is a session-only action).
 */
export function requireHumanUser(): string {
  if (headers().get('authorization') !== null) {
    throw new HttpError(403, 'token_auth_not_allowed');
  }
  const u = proxyUser(headers());
  if (!u) throw new HttpError(401, 'unauthenticated');
  return u;
}

/**
 * Proxy identity, trusted only when `TRUST_PROXY_AUTH=1`.
 *
 * Only the single `Remote-User` header is accepted. Header lookup is itself
 * case-insensitive, which is what makes `Remote-User` and `remote-user` both
 * match. Alternate names such as `X-Remote-User` must not be trusted: Caddy's
 * forward_auth forwards client-supplied headers unchanged, so accepting them
 * would let any user who passed the auth proxy impersonate another owner.
 *
 * Exported for auth regression tests.
 */
export function proxyUser(h: { get(name: string): string | null }): string | null {
  if (process.env.TRUST_PROXY_AUTH !== '1') {
    // Dev mode without a reverse proxy: single-user fallback.
    return process.env.DEV_USER || 'dev';
  }
  const v = h.get('remote-user')?.trim();
  if (v && /^[A-Za-z0-9_.\-@]{1,64}$/.test(v)) return v;
  return null;
}

/** Fixed owner for agent-token requests. Never derived from the request. */
export function agentOwner(): string {
  return process.env.AGENT_OWNER || process.env.LEGACY_OWNER || 'cup';
}

/** Resolve an `Authorization` header. Exported for auth regression tests. */
export function agentUserFromAuthHeader(authorization: string): string | null {
  const match = /^Bearer[ \t]+(\S+)$/i.exec(authorization.trim());
  if (!match) return null;
  const expected = process.env.AGENT_TOKEN;
  if (expected) {
    const presented = Buffer.from(match[1]);
    const secret = Buffer.from(expected);
    if (presented.length === secret.length && timingSafeEqual(presented, secret)) {
      return agentOwner();
    }
  }
  // Not the agent token: try a per-user token.
  return ownerForToken(match[1]);
}

export function requireUser(): string {
  const u = getCurrentUser();
  if (!u) {
    throw new HttpError(401, 'unauthenticated');
  }
  return u;
}

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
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
