import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Set before the first getDb() call: the module caches its handle.
const dbDir = mkdtempSync(join(tmpdir(), 'simple-todo-tokens-'));
process.env.DB_PATH = join(dbDir, 'test.db');

import { getDb } from '../src/lib/db';
import {
  createApiToken,
  listApiTokens,
  ownerForToken,
  revokeApiToken,
  TOKEN_NAME_MAX,
} from '../src/lib/tokens';

after(() => {
  getDb().close();
  rmSync(dbDir, { recursive: true, force: true });
});

test('persists only a SHA-256 hash of the plaintext token', () => {
  const created = createApiToken('alice', 'laptop');
  assert.match(created.token, /^todo_[A-Za-z0-9_-]{43}$/);

  const row = getDb()
    .prepare(`SELECT owner, name, token_hash FROM api_tokens WHERE id = ?`)
    .get(created.id) as { owner: string; name: string; token_hash: string };

  assert.equal(row.owner, 'alice');
  assert.equal(row.name, 'laptop');
  assert.equal(row.token_hash, createHash('sha256').update(created.token).digest('hex'));
  // The stored value must not contain (and therefore cannot be) the secret.
  assert.ok(!row.token_hash.includes(created.token.slice('todo_'.length)));
});

test('listing exposes metadata only, never the token or hash', () => {
  createApiToken('alice', 'listed');
  const listed = listApiTokens('alice');
  assert.ok(listed.length > 0);
  for (const meta of listed) {
    assert.deepEqual(
      Object.keys(meta).sort(),
      ['created_at', 'id', 'last_used_at', 'name']
    );
  }
});

test('tokens resolve to their own owner and revocation is owner-scoped', () => {
  const alice = createApiToken('alice', 'a');
  const bob = createApiToken('bob', 'b');

  assert.equal(ownerForToken(alice.token), 'alice');
  assert.equal(ownerForToken(bob.token), 'bob');

  // Cross-owner revocation must not work, and must not leak existence.
  assert.equal(revokeApiToken('bob', alice.id), false);
  assert.equal(revokeApiToken('alice', bob.id), false);
  assert.equal(ownerForToken(alice.token), 'alice');
  assert.equal(ownerForToken(bob.token), 'bob');

  assert.equal(revokeApiToken('alice', alice.id), true);
  assert.equal(ownerForToken(alice.token), null);
});

test('rejects malformed and unknown tokens', () => {
  assert.equal(ownerForToken(''), null);
  assert.equal(ownerForToken('todo_short'), null);
  assert.equal(ownerForToken(`todo_${'A'.repeat(42)}`), null);
  assert.equal(ownerForToken(`todo_${'A'.repeat(43)}`), null);
  assert.equal(ownerForToken(`Bearer todo_${'A'.repeat(43)}`), null);
});

test('records last_used_at only after the token is used', () => {
  const created = createApiToken('carol', 'last-used');
  const before = getDb()
    .prepare(`SELECT last_used_at FROM api_tokens WHERE id = ?`)
    .get(created.id) as { last_used_at: string | null };
  assert.equal(before.last_used_at, null);

  assert.equal(ownerForToken(created.token), 'carol');

  const afterUse = getDb()
    .prepare(`SELECT last_used_at FROM api_tokens WHERE id = ?`)
    .get(created.id) as { last_used_at: string | null };
  assert.notEqual(afterUse.last_used_at, null);
});

test('trims and truncates names, defaulting blank names to "token"', () => {
  const long = createApiToken('dave', 'x'.repeat(TOKEN_NAME_MAX + 10));
  const blank = createApiToken('dave', '   ');
  const longRow = getDb()
    .prepare(`SELECT name FROM api_tokens WHERE id = ?`)
    .get(long.id) as { name: string };
  const blankRow = getDb()
    .prepare(`SELECT name FROM api_tokens WHERE id = ?`)
    .get(blank.id) as { name: string };

  assert.equal(longRow.name.length, TOKEN_NAME_MAX);
  assert.equal(blankRow.name, 'token');
});
