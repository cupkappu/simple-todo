import { test, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Set before the first getDb() call: the module caches its handle.
const dbDir = mkdtempSync(join(tmpdir(), 'simple-todo-auth-'));
process.env.DB_PATH = join(dbDir, 'test.db');

import { agentOwner, agentUserFromAuthHeader, proxyUser } from '../src/lib/auth';
import { createApiToken } from '../src/lib/tokens';
import { getDb } from '../src/lib/db';

const ENV_KEYS = ['AGENT_TOKEN', 'AGENT_OWNER', 'LEGACY_OWNER', 'TRUST_PROXY_AUTH', 'DEV_USER'] as const;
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

/** Mimics Next's case-insensitive `Headers#get` for the headers a test sets. */
function headerBag(values: Record<string, string>): { get(name: string): string | null } {
  return {
    get(name: string) {
      const wanted = name.toLowerCase();
      for (const [key, value] of Object.entries(values)) {
        if (key.toLowerCase() === wanted) return value;
      }
      return null;
    },
  };
}

test('a client-supplied X-Remote-User is never trusted', () => {
  process.env.TRUST_PROXY_AUTH = '1';

  assert.equal(proxyUser(headerBag({ 'X-Remote-User': 'cup' })), null);
  assert.equal(proxyUser(headerBag({ 'x-remote-user': 'cup' })), null);
  assert.equal(proxyUser(headerBag({ 'X-Remote-User': 'cup', 'X-Forwarded-User': 'cup' })), null);
});

test('Remote-User is still trusted (lookup is case-insensitive)', () => {
  process.env.TRUST_PROXY_AUTH = '1';

  assert.equal(proxyUser(headerBag({ 'Remote-User': 'alice' })), 'alice');
  assert.equal(proxyUser(headerBag({ 'remote-user': ' bob ' })), 'bob');
  assert.equal(proxyUser(headerBag({ 'REMOTE-USER': 'carol' })), 'carol');
  assert.equal(proxyUser(headerBag({ 'Remote-User': 'not valid!' })), null);
  assert.equal(proxyUser(headerBag({})), null);
});

test('without TRUST_PROXY_AUTH=1 keeps the single-user dev fallback', () => {
  delete process.env.TRUST_PROXY_AUTH;
  process.env.DEV_USER = 'dev-user';
  assert.equal(proxyUser(headerBag({ 'X-Remote-User': 'cup' })), 'dev-user');
  assert.equal(proxyUser(headerBag({ 'Remote-User': 'alice' })), 'dev-user');

  delete process.env.DEV_USER;
  assert.equal(proxyUser(headerBag({ 'Remote-User': 'alice' })), 'dev');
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
