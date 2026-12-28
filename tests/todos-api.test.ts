import { test, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

// Set before the first getDb() call: the module caches its handle.
const dbDir = mkdtempSync(join(tmpdir(), 'simple-todo-api-'));
process.env.DB_PATH = join(dbDir, 'test.db');
process.env.TRUST_PROXY_AUTH = '1';
delete process.env.DEV_USER;
delete process.env.AGENT_TOKEN;

import { PATCH, PUT, GET } from '../src/app/api/todos/[id]/route';
import { POST as createPost } from '../src/app/api/todos/route';
import { getDb } from '../src/lib/db';
import { createTodo, getTodo } from '../src/lib/todos';
import { createApiToken } from '../src/lib/tokens';

const require = createRequire(import.meta.url);
const { requestAsyncStorage } = require(
  'next/dist/client/components/request-async-storage.external.js'
);

type RouteHandler = (
  req: Request,
  ctx: { params: { id: string } }
) => Promise<Response>;

function withRequestHeaders<T>(headers: Record<string, string>, fn: () => Promise<T>): Promise<T> {
  return requestAsyncStorage.run({ headers: new Headers(headers) }, fn);
}

const ALICE = { 'remote-user': 'alice' };

async function callPatch(
  id: number | string,
  body: unknown,
  opts: { headers?: Record<string, string>; handler?: RouteHandler } = {}
): Promise<{ status: number; json: Record<string, unknown> }> {
  const headers: Record<string, string> = opts.headers
    ? { ...opts.headers }
    : { 'content-type': 'application/json', ...ALICE };
  const req = new Request(`http://localhost/api/todos/${id}`, {
    method: 'PATCH',
    headers,
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const handler = opts.handler ?? PATCH;
  const res = await withRequestHeaders(headers, () =>
    handler(req, { params: { id: String(id) } })
  );
  return { status: res.status, json: await res.json() };
}

async function callPut(
  id: number | string,
  body: unknown,
  headers: Record<string, string> = ALICE
): Promise<{ status: number; json: Record<string, unknown> }> {
  const req = new Request(`http://localhost/api/todos/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const res = await withRequestHeaders(
    { 'content-type': 'application/json', ...headers },
    () => PUT(req, { params: { id: String(id) } })
  );
  return { status: res.status, json: await res.json() };
}

async function callGet(
  id: number | string,
  headers: Record<string, string> = ALICE
): Promise<{ status: number; json: Record<string, unknown> }> {
  const req = new Request(`http://localhost/api/todos/${id}`, { method: 'GET', headers });
  const res = await withRequestHeaders(headers, () =>
    GET(req, { params: { id: String(id) } })
  );
  return { status: res.status, json: await res.json() };
}

async function callCreate(
  body: unknown,
  headers: Record<string, string> = ALICE
): Promise<{ status: number; json: Record<string, unknown> }> {
  const allHeaders = { 'content-type': 'application/json', ...headers };
  const req = new Request('http://localhost/api/todos', {
    method: 'POST',
    headers: allHeaders,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const res = await withRequestHeaders(allHeaders, () => createPost(req));
  return { status: res.status, json: await res.json() };
}

function seed(owner = 'alice', overrides: Partial<Parameters<typeof createTodo>[1]> = {}) {
  return createTodo(owner, {
    title: 'original title',
    notes: 'original notes',
    emoji: 'winking_face.svg',
    tags: ['work'],
    priority: 'medium',
    due_date: '2026-01-15',
    ...overrides,
  });
}

function snapshot(owner: string, id: number) {
  const t = getTodo(owner, id);
  const { updated_at: _ignored, ...rest } = t;
  return rest;
}

beforeEach(() => {
  const db = getDb();
  db.prepare('DELETE FROM todo_tags').run();
  db.prepare('DELETE FROM todos').run();
  db.prepare('DELETE FROM tags').run();
  db.prepare('DELETE FROM api_tokens').run();
});

after(() => {
  getDb().close();
  rmSync(dbDir, { recursive: true, force: true });
});

test('PATCH updates title, notes, priority and due_date and returns the full Todo', async () => {
  const todo = seed();

  const res = await callPatch(todo.id, {
    title: '  updated title  ',
    notes: 'updated notes',
    priority: 'high',
    due_date: '2026-03-01',
  });

  assert.equal(res.status, 200);
  assert.equal(res.json.title, 'updated title');
  assert.equal(res.json.notes, 'updated notes');
  assert.equal(res.json.priority, 'high');
  assert.equal(res.json.due_date, '2026-03-01');
  // Untouched fields and immutable fields stay intact.
  assert.equal(res.json.id, todo.id);
  assert.equal(res.json.owner, 'alice');
  assert.equal(res.json.emoji, 'winking_face.svg');
  assert.deepEqual(res.json.tags, ['work']);
  assert.equal(res.json.completed, 0);
  assert.equal(res.json.position, todo.position);
  assert.equal(res.json.created_at, todo.created_at);
  assert.deepEqual(res.json, getTodo('alice', todo.id));

  const got = await callGet(todo.id);
  assert.equal(got.status, 200);
  assert.deepEqual(got.json, res.json);
});

test('PATCH is partial: omitted fields are not changed', async () => {
  const todo = seed();

  const res = await callPatch(todo.id, { priority: 'low' });

  assert.equal(res.status, 200);
  assert.equal(res.json.priority, 'low');
  assert.equal(res.json.title, todo.title);
  assert.equal(res.json.notes, todo.notes);
  assert.equal(res.json.emoji, todo.emoji);
  assert.equal(res.json.due_date, todo.due_date);
  assert.deepEqual(res.json.tags, todo.tags);
  assert.equal(res.json.completed, todo.completed);
});

test('PATCH clears nullable fields with null', async () => {
  const todo = seed();

  const res = await callPatch(todo.id, { notes: null, due_date: null, emoji: null });

  assert.equal(res.status, 200);
  assert.equal(res.json.notes, null);
  assert.equal(res.json.due_date, null);
  assert.equal(res.json.emoji, null);
  assert.equal(res.json.title, todo.title);
  assert.equal(res.json.priority, todo.priority);
});

test('PATCH updates completed and tags', async () => {
  const todo = seed();

  const done = await callPatch(todo.id, { completed: true });
  assert.equal(done.status, 200);
  assert.equal(done.json.completed, 1);

  const undone = await callPatch(todo.id, { completed: false });
  assert.equal(undone.status, 200);
  assert.equal(undone.json.completed, 0);

  const tagged = await callPatch(todo.id, { tags: ['Work', 'home stuff'] });
  assert.equal(tagged.status, 200);
  assert.deepEqual(tagged.json.tags, ['home-stuff', 'work']);

  const cleared = await callPatch(todo.id, { tags: [] });
  assert.equal(cleared.status, 200);
  assert.deepEqual(cleared.json.tags, []);
});

test('PATCH rejects invalid field values and leaves the todo unchanged', async () => {
  const todo = seed();
  const before = snapshot('alice', todo.id);

  const cases: Array<[Record<string, unknown>, string]> = [
    [{ title: '' }, 'title_required'],
    [{ title: '   ' }, 'title_required'],
    [{ title: 123 }, 'invalid_title'],
    [{ title: 'x'.repeat(201) }, 'invalid_title'],
    [{ notes: 123 }, 'invalid_notes'],
    [{ notes: 'x'.repeat(5001) }, 'invalid_notes'],
    [{ emoji: 42 }, 'invalid_emoji'],
    [{ emoji: 'x'.repeat(101) }, 'invalid_emoji'],
    [{ priority: 'urgent' }, 'invalid_priority'],
    [{ priority: null }, 'invalid_priority'],
    [{ due_date: '2026/01/01' }, 'invalid_due_date'],
    [{ due_date: '2026-13-01' }, 'invalid_due_date'],
    [{ due_date: '2026-02-30' }, 'invalid_due_date'],
    [{ due_date: 20260101 }, 'invalid_due_date'],
    [{ completed: 'true' }, 'invalid_completed'],
    [{ completed: 1 }, 'invalid_completed'],
    [{ tags: 'bad!!tag' }, 'invalid_tags'],
    [{ tags: [1] }, 'invalid_tags'],
    [{ tags: Array.from({ length: 13 }, (_, i) => `tag${i}`) }, 'invalid_tags'],
  ];

  for (const [body, error] of cases) {
    const res = await callPatch(todo.id, body);
    assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}`);
    assert.equal(res.json.error, error, `unexpected error for ${JSON.stringify(body)}`);
  }

  assert.deepEqual(snapshot('alice', todo.id), before);
});

test('PATCH rejects unknown fields, including alongside valid fields', async () => {
  const todo = seed();
  const before = snapshot('alice', todo.id);

  const unknown = await callPatch(todo.id, { foo: 'bar' });
  assert.equal(unknown.status, 400);
  assert.deepEqual(unknown.json, { error: 'unknown_field', field: 'foo' });

  const mixed = await callPatch(todo.id, { title: 'should not apply', foo: 'bar' });
  assert.equal(mixed.status, 400);
  assert.equal(mixed.json.error, 'unknown_field');
  assert.deepEqual(snapshot('alice', todo.id), before);
});

test('PATCH rejects immutable fields instead of modifying them', async () => {
  const todo = seed();
  const before = snapshot('alice', todo.id);
  const attempts: Array<[string, unknown]> = [
    ['id', 9999],
    ['owner', 'bob'],
    ['created_at', '2000-01-01 00:00:00'],
    ['updated_at', '2000-01-01 00:00:00'],
    ['position', 42],
  ];

  for (const [field, value] of attempts) {
    const res = await callPatch(todo.id, { title: 'changed', [field]: value });
    assert.equal(res.status, 400, `expected 400 for ${field}`);
    assert.deepEqual(res.json, { error: 'immutable_field', field });
  }

  assert.deepEqual(snapshot('alice', todo.id), before);
});

test('PATCH rejects malformed bodies and wrong content types with 4xx', async () => {
  const todo = seed();

  const emptyObject = await callPatch(todo.id, {});
  assert.equal(emptyObject.status, 400);
  assert.equal(emptyObject.json.error, 'empty_body');

  const emptyRaw = await callPatch(todo.id, undefined);
  assert.equal(emptyRaw.status, 400);
  assert.equal(emptyRaw.json.error, 'invalid_json');

  const brokenJson = await callPatch(todo.id, '{"title":');
  assert.equal(brokenJson.status, 400);
  assert.equal(brokenJson.json.error, 'invalid_json');

  for (const body of [null, [], '"hello"', 42]) {
    const res = await callPatch(todo.id, body);
    assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}`);
    assert.equal(res.json.error, 'invalid_body');
  }

  const wrongType = await callPatch(todo.id, { title: 'nope' }, {
    headers: { ...ALICE, 'content-type': 'text/plain' },
  });
  assert.equal(wrongType.status, 415);
  assert.equal(wrongType.json.error, 'unsupported_media_type');

  const missingType = await callPatch(todo.id, { title: 'nope' }, {
    headers: ALICE,
  });
  assert.equal(missingType.status, 415);
  assert.equal(missingType.json.error, 'unsupported_media_type');

  const charsetType = await callPatch(todo.id, { title: 'ok' }, {
    headers: { ...ALICE, 'content-type': 'application/json; charset=utf-8' },
  });
  assert.equal(charsetType.status, 200);
});

test('PATCH requires auth and cannot touch another user\'s todo', async () => {
  const aliceTodo = seed('alice');

  const noAuth = await callPatch(aliceTodo.id, { title: 'hacked' }, {
    headers: { 'content-type': 'application/json' },
  });
  assert.equal(noAuth.status, 401);
  assert.equal(noAuth.json.error, 'unauthenticated');

  const badToken = await callPatch(aliceTodo.id, { title: 'hacked' }, {
    headers: { 'content-type': 'application/json', authorization: 'Bearer nope' },
  });
  assert.equal(badToken.status, 401);
  assert.equal(badToken.json.error, 'unauthenticated');

  const bobToken = createApiToken('bob', 'bob-cli');
  const crossOwner = await callPatch(aliceTodo.id, { title: 'hacked' }, {
    headers: { 'content-type': 'application/json', authorization: `Bearer ${bobToken.token}` },
  });
  assert.equal(crossOwner.status, 404);
  assert.equal(crossOwner.json.error, 'not_found');

  const aliceToken = createApiToken('alice', 'alice-cli');
  const ownToken = await callPatch(aliceTodo.id, { title: 'via token' }, {
    headers: { 'content-type': 'application/json', authorization: `Bearer ${aliceToken.token}` },
  });
  assert.equal(ownToken.status, 200);
  assert.equal(ownToken.json.title, 'via token');
  assert.equal(ownToken.json.owner, 'alice');
});

test('PATCH returns 404 for missing todos and 400 for invalid ids', async () => {
  const missing = await callPatch(999999, { title: 'nope' });
  assert.equal(missing.status, 404);
  assert.equal(missing.json.error, 'not_found');

  for (const id of ['abc', '0', '-1', '1.5']) {
    const res = await callPatch(id, { title: 'nope' });
    assert.equal(res.status, 400, `expected 400 for id ${id}`);
    assert.equal(res.json.error, 'invalid_id');
  }
});

test('PUT shares PATCH validation and still supports partial updates', async () => {
  const todo = seed();

  const ok = await callPut(todo.id, { title: 'via put', tags: ['x'] });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.title, 'via put');
  assert.deepEqual(ok.json.tags, ['x']);

  const unknown = await callPut(todo.id, { foo: 1 });
  assert.equal(unknown.status, 400);
  assert.equal(unknown.json.error, 'unknown_field');

  const immutable = await callPut(todo.id, { owner: 'bob' });
  assert.equal(immutable.status, 400);
  assert.equal(immutable.json.error, 'immutable_field');

  const empty = await callPut(todo.id, {});
  assert.equal(empty.status, 400);
  assert.equal(empty.json.error, 'empty_body');
});

test('POST /api/todos create behaviour is unchanged', async () => {
  const res = await callCreate({
    title: '  created title  ',
    notes: 'created notes',
    emoji: 'winking_face.svg',
    tags: ['Work', 'home stuff'],
    priority: 'high',
    due_date: '2026-12-31',
  });

  assert.equal(res.status, 201);
  assert.equal(res.json.title, 'created title');
  assert.equal(res.json.notes, 'created notes');
  assert.equal(res.json.emoji, 'winking_face.svg');
  assert.deepEqual(res.json.tags, ['home-stuff', 'work']);
  assert.equal(res.json.priority, 'high');
  assert.equal(res.json.due_date, '2026-12-31');
  assert.equal(res.json.completed, 0);
  assert.equal(res.json.owner, 'alice');

  const defaults = await callCreate({ title: 'defaults' });
  assert.equal(defaults.status, 201);
  assert.equal(defaults.json.priority, 'medium');
  assert.equal(defaults.json.notes, null);
  assert.equal(defaults.json.due_date, null);

  const blankTitle = await callCreate({ title: '   ' });
  assert.equal(blankTitle.status, 400);
  assert.equal(blankTitle.json.error, 'title_required');

  const badJson = await callCreate('{');
  assert.equal(badJson.status, 400);
  assert.equal(badJson.json.error, 'invalid_json');

  const noAuth = await callCreate({ title: 'x' }, { 'content-type': 'application/json' });
  assert.equal(noAuth.status, 401);
  assert.equal(noAuth.json.error, 'unauthenticated');
});
