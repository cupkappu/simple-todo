import { createHash, randomBytes } from 'node:crypto';
import { getDb } from './db';

/**
 * Per-user API tokens.
 *
 * A token is `todo_` + 32 random bytes (base64url) and is scoped to one owner:
 * whichever user generated it. Only the SHA-256 hash is persisted, so a leaked
 * database dump cannot be replayed as a credential. Tokens are managed through
 * the human-auth path only (see requireHumanUser in auth.ts) — a token can
 * never mint, list, or revoke tokens.
 */

const PREFIX = 'todo_';
const TOKEN_RE = /^todo_[A-Za-z0-9_-]{43}$/;
export const TOKEN_NAME_MAX = 60;

export interface ApiTokenMeta {
  id: number;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

export interface ApiTokenCreated extends ApiTokenMeta {
  token: string;
}

export function createApiToken(owner: string, name: string): ApiTokenCreated {
  const token = PREFIX + randomBytes(32).toString('base64url');
  const cleanName = name.trim().slice(0, TOKEN_NAME_MAX) || 'token';
  const info = getDb()
    .prepare(`INSERT INTO api_tokens (owner, name, token_hash) VALUES (?, ?, ?)`)
    .run(owner, cleanName, createHash('sha256').update(token).digest('hex'));
  const row = getDb()
    .prepare(`SELECT id, name, created_at, last_used_at FROM api_tokens WHERE id = ?`)
    .get(Number(info.lastInsertRowid)) as ApiTokenMeta;
  return { ...row, token };
}

export function listApiTokens(owner: string): ApiTokenMeta[] {
  return getDb()
    .prepare(
      `SELECT id, name, created_at, last_used_at FROM api_tokens WHERE owner = ? ORDER BY id DESC`
    )
    .all(owner) as ApiTokenMeta[];
}

/** Delete one of the owner's tokens. Returns false when it does not exist. */
export function revokeApiToken(owner: string, id: number): boolean {
  const info = getDb()
    .prepare(`DELETE FROM api_tokens WHERE id = ? AND owner = ?`)
    .run(id, owner);
  return info.changes > 0;
}

/**
 * Resolve a bearer token to its owner, or null when it is not a live token.
 * `last_used_at` is touched at most once a minute to keep writes cheap.
 */
export function ownerForToken(token: string): string | null {
  if (!TOKEN_RE.test(token)) return null;
  const db = getDb();
  const row = db
    .prepare(`SELECT id, owner FROM api_tokens WHERE token_hash = ?`)
    .get(createHash('sha256').update(token).digest('hex')) as { id: number; owner: string } | undefined;
  if (!row) return null;
  db.prepare(
    `UPDATE api_tokens SET last_used_at = datetime('now')
      WHERE id = ? AND (last_used_at IS NULL OR last_used_at < datetime('now','-60 seconds'))`
  ).run(row.id);
  return row.owner;
}
