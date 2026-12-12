#!/usr/bin/env node
// Run pending schema migrations before the Next server starts.
// Idempotent — safe to run multiple times.
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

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
`);

db.exec(`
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

const cols = db.prepare(`PRAGMA table_info(todos)`).all();
if (!cols.some((c) => c.name === 'owner')) {
  console.log('[migrate] adding owner column');
  db.exec(`ALTER TABLE todos ADD COLUMN owner TEXT NOT NULL DEFAULT ''`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_todos_owner ON todos(owner)`);
}

const legacyAssignee = process.env.LEGACY_OWNER;
if (legacyAssignee) {
  const r = db
    .prepare(`UPDATE todos SET owner = ? WHERE owner = ''`)
    .run(legacyAssignee);
  if (r.changes > 0) {
    console.log(`[migrate] assigned ${r.changes} legacy todo(s) to "${legacyAssignee}"`);
  } else {
    console.log(`[migrate] no legacy todos to assign`);
  }
}

console.log('[migrate] done');
db.close();
