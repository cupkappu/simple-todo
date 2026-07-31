#!/usr/bin/env node
// Backup the SQLite DB inside the container to a timestamped file on host.
// Run BEFORE any destructive operation.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CONTAINER = 'simple-todo';
const BACKUP_DIR = path.join(__dirname, '..', '.backups');
const STAMP = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const OUT = path.join(BACKUP_DIR, `todo-${STAMP}.db`);

fs.mkdirSync(BACKUP_DIR, { recursive: true });

console.log(`[backup] checkpoint WAL + dumping ${CONTAINER}:/app/data/todo.db → ${OUT}`);

// Ask the container to checkpoint WAL so the dump is consistent
execSync(
  `docker exec ${CONTAINER} node -e "const D=require('better-sqlite3'); const d=new D('/app/data/todo.db'); d.pragma('wal_checkpoint(FULL)');"`,
  { stdio: 'inherit' }
);

const data = execSync(`docker exec ${CONTAINER} cat /app/data/todo.db`);
fs.writeFileSync(OUT, data);

// Verify backup is readable
const Database = require('better-sqlite3');
const db = new Database(OUT, { readonly: true });
const count = db.prepare('SELECT COUNT(*) AS c FROM todos').get().c;
db.close();

console.log(`[backup] wrote ${OUT} (${data.length} bytes, ${count} todo rows)`);
