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
