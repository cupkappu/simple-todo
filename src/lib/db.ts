import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

export type Priority = 'low' | 'medium' | 'high';

export interface Todo {
  id: number;
  owner: string;
  title: string;
  notes: string | null;
  emoji: string | null; // Dotto Emoji SVG filename, e.g. "winking_face.svg"
  tags: string[]; // tag names attached to this todo
  priority: Priority;
  due_date: string | null; // YYYY-MM-DD
  completed: number; // 0 | 1
  position: number;
  created_at: string;
  updated_at: string;
}

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'data', 'todo.db');
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      notes TEXT,
      emoji TEXT,
      priority TEXT NOT NULL DEFAULT 'medium',
      due_date TEXT,
      completed INTEGER NOT NULL DEFAULT 0,
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_todos_completed ON todos(completed);
    CREATE INDEX IF NOT EXISTS idx_todos_position ON todos(position);
    CREATE INDEX IF NOT EXISTS idx_todos_owner ON todos(owner);

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(owner, name)
    );
    CREATE INDEX IF NOT EXISTS idx_tags_owner ON tags(owner);

    CREATE TABLE IF NOT EXISTS todo_tags (
      todo_id INTEGER NOT NULL,
      tag_id INTEGER NOT NULL,
      PRIMARY KEY (todo_id, tag_id),
      FOREIGN KEY (todo_id) REFERENCES todos(id) ON DELETE CASCADE,
      FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_todo_tags_tag ON todo_tags(tag_id);
    CREATE TABLE IF NOT EXISTS api_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      token_hash TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_used_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_api_tokens_owner ON api_tokens(owner);
  `);
  // Schema migration for old DBs that predate the owner column.
  const cols = db.prepare(`PRAGMA table_info(todos)`).all() as { name: string }[];
  if (!cols.some((c) => c.name === 'owner')) {
    db.exec(`ALTER TABLE todos ADD COLUMN owner TEXT NOT NULL DEFAULT ''`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_todos_owner ON todos(owner)`);
  }
  // Schema migration for DBs that predate the emoji column.
  if (!cols.some((c) => c.name === 'emoji')) {
    db.exec(`ALTER TABLE todos ADD COLUMN emoji TEXT`);
  }
  // Backfill legacy rows (owner='') into a designated user, if configured.
  const legacyAssignee = process.env.LEGACY_OWNER;
  if (legacyAssignee) {
    const r = db.prepare(`UPDATE todos SET owner = ? WHERE owner = ''`).run(legacyAssignee);
    if (r.changes > 0) {
      console.log(`[db] assigned ${r.changes} legacy todo(s) to "${legacyAssignee}"`);
    }
  }
  _db = db;
  return db;
}

// ---- tag helpers ----

const TAG_RE = /^[a-z0-9][a-z0-9 \-_/]{0,31}$/;

/** Normalize a user-typed tag name. Returns null if invalid. */
export function normalizeTagName(raw: string): string | null {
  const t = raw.trim().toLowerCase().replace(/\s+/g, '-');
  if (!TAG_RE.test(t)) return null;
  return t;
}

/** Insert new tags for an owner, returning the row id for each input name. */
function upsertTags(owner: string, names: string[]): Map<string, number> {
  if (names.length === 0) return new Map();
  const db = getDb();
  const select = db.prepare(`SELECT id FROM tags WHERE owner = ? AND name = ?`);
  const insert = db.prepare(`INSERT INTO tags (owner, name) VALUES (?, ?)`);
  const map = new Map<string, number>();
  const tx = db.transaction((owner: string, names: string[]) => {
    for (const n of names) {
      const existing = select.get(owner, n) as { id: number } | undefined;
      if (existing) {
        map.set(n, existing.id);
      } else {
        const info = insert.run(owner, n);
        map.set(n, Number(info.lastInsertRowid));
      }
    }
  });
  tx(owner, names);
  return map;
}

/** Replace the tag set on a todo (inserts new tags, drops removed ones). */
export function setTodoTags(owner: string, todoId: number, tagNames: string[]): void {
  const db = getDb();
  const tagIds = Array.from(upsertTags(owner, tagNames).values());
  const tx = db.transaction(() => {
    db.prepare(`DELETE FROM todo_tags WHERE todo_id = ?`).run(todoId);
    const ins = db.prepare(`INSERT OR IGNORE INTO todo_tags (todo_id, tag_id) VALUES (?, ?)`);
    for (const id of tagIds) ins.run(todoId, id);
  });
  tx();
  // Clean up any orphan tag rows (no todo references).
  db.prepare(
    `DELETE FROM tags WHERE owner = ? AND id NOT IN (SELECT DISTINCT tag_id FROM todo_tags WHERE tag_id IN (SELECT id FROM tags WHERE owner = ?))`
  ).run(owner, owner);
}

/** Batch-fetch tags for many todos. Mutates the rows in place by adding `tags: string[]`. */
export function attachTagsToTodos(owner: string, todos: Omit<Todo, 'tags'>[]): Todo[] {
  if (todos.length === 0) return [];
  const db = getDb();
  const ids = todos.map((t) => t.id);
  const placeholders = ids.map(() => '?').join(',');
  const rows = db
    .prepare(
      `SELECT tt.todo_id AS todo_id, t.name AS name
         FROM todo_tags tt
         JOIN tags t ON t.id = tt.tag_id
        WHERE t.owner = ? AND tt.todo_id IN (${placeholders})
        ORDER BY t.name ASC`
    )
    .all(owner, ...ids) as { todo_id: number; name: string }[];
  const byTodo = new Map<number, string[]>();
  for (const r of rows) {
    let arr = byTodo.get(r.todo_id);
    if (!arr) {
      arr = [];
      byTodo.set(r.todo_id, arr);
    }
    arr.push(r.name);
  }
  return todos.map((t) => ({ ...t, tags: byTodo.get(t.id) ?? [] }));
}

/** List the distinct tag names currently in use by this owner. */
export function listOwnerTags(owner: string): { name: string; count: number }[] {
  return getDb()
    .prepare(
      `SELECT t.name AS name, COUNT(tt.todo_id) AS count
         FROM tags t
         LEFT JOIN todo_tags tt ON tt.tag_id = t.id
        WHERE t.owner = ?
        GROUP BY t.id
        ORDER BY count DESC, t.name ASC`
    )
    .all(owner) as { name: string; count: number }[];
}
