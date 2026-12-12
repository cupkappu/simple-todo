import { test, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Set before the first getDb() call: the module caches its handle.
const dbDir = mkdtempSync(join(tmpdir(), 'simple-todo-auth-'));
process.env.DB_PATH = join(dbDir, 'test.db');

import { agentOwner, agentUserFromAuthHeader } from '../src/lib/auth';
import { createApiToken } from '../src/lib/tokens';
import { getDb } from '../src/lib/db';

const ENV_KEYS = ['AGENT_TOKEN', 'AGENT_OWNER', 'LEGACY_OWNER'] as const;
const originalEnv = Object.fromEntries(
  ENV_KEYS.map((k) => [k, process.env[k]])
) as Record<(typeof ENV_KEYS)[number], string | undefined>;

afterEach(() => {
  for (const k of ENV_KEYS) {
    const v = originalEnv[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

after(() => {
  getDb().close();
  rmSync(dbDir, { recursive: true, force: true });
});

test('agent bearer token resolves to the fixed agent owner', () => {
  process.env.AGENT_TOKEN = 'agent-secret';
  process.env.AGENT_OWNER = 'agent-owner';

  assert.equal(agentUserFromAuthHeader('Bearer agent-secret'), 'agent-owner');
  assert.equal(agentUserFromAuthHeader('bearer   agent-secret'), 'agent-owner');
  assert.equal(agentUserFromAuthHeader('Bearer agent-secre'), null);
  assert.equal(agentUserFromAuthHeader('Bearer agent-secret2'), null);
  assert.equal(agentUserFromAuthHeader('Bearer agent secret'), null);
});

test('agent owner falls back to LEGACY_OWNER, then "cup"', () => {
  process.env.AGENT_TOKEN = 't';
  delete process.env.AGENT_OWNER;
  process.env.LEGACY_OWNER = 'legacy';
  assert.equal(agentUserFromAuthHeader('Bearer t'), 'legacy');

  delete process.env.LEGACY_OWNER;
  assert.equal(agentUserFromAuthHeader('Bearer t'), 'cup');
  assert.equal(agentOwner(), 'cup');
});

test('an Authorization header never falls back to the proxy identity', () => {
  delete process.env.AGENT_TOKEN;
  assert.equal(agentUserFromAuthHeader('Bearer anything'), null);
  assert.equal(agentUserFromAuthHeader('Basic dXNlcjpwYXNz'), null);
  assert.equal(agentUserFromAuthHeader(''), null);
  assert.equal(agentUserFromAuthHeader('Bearer'), null);
});

test('per-user token resolves to exactly its owner', () => {
  process.env.AGENT_TOKEN = 'agent-secret';
  const alice = createApiToken('alice', 'cli');

  assert.equal(agentUserFromAuthHeader(`Bearer ${alice.token}`), 'alice');
  assert.equal(agentUserFromAuthHeader(`Bearer  ${alice.token}`), 'alice');
  assert.equal(agentUserFromAuthHeader(`Bearer ${alice.token}x`), null);
});
