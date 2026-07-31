import { getDb, type Todo, type Priority } from './db';

export function listTodos(owner: string): Todo[] {
  return getDb()
    .prepare(
      `SELECT * FROM todos WHERE owner = ? ORDER BY completed ASC, position ASC, id ASC`
    )
    .all(owner) as Todo[];
}

export function createTodo(
  owner: string,
  input: {
    title: string;
    notes?: string | null;
    emoji?: string | null;
    priority?: Priority;
    due_date?: string | null;
  }
): Todo {
  const db = getDb();
  const max = (
    db.prepare(`SELECT COALESCE(MAX(position), 0) AS m FROM todos WHERE owner = ?`).get(owner) as { m: number }
  ).m;
  const stmt = db.prepare(
    `INSERT INTO todos (owner, title, notes, emoji, priority, due_date, position)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const info = stmt.run(
    owner,
    input.title.trim(),
    input.notes?.trim() || null,
    input.emoji || null,
    input.priority || 'medium',
    input.due_date || null,
    max + 1
  );
  return getTodo(owner, Number(info.lastInsertRowid));
}

export function getTodo(owner: string, id: number): Todo {
  const row = getDb()
    .prepare(`SELECT * FROM todos WHERE id = ? AND owner = ?`)
    .get(id, owner) as Todo | undefined;
  if (!row) throw new Error('Todo not found');
  return row;
}

export function updateTodo(
  owner: string,
  id: number,
  patch: Partial<{
    title: string;
    notes: string | null;
    emoji: string | null;
    priority: Priority;
    due_date: string | null;
    completed: boolean;
  }>
): Todo {
  // Ensure ownership before update
  getTodo(owner, id);
  const fields: string[] = [];
  const values: unknown[] = [];
  if (patch.title !== undefined) {
    fields.push('title = ?');
    values.push(patch.title.trim());
  }
  if (patch.notes !== undefined) {
    fields.push('notes = ?');
    values.push(patch.notes?.trim() || null);
  }
  if (patch.emoji !== undefined) {
    fields.push('emoji = ?');
    values.push(patch.emoji || null);
  }
  if (patch.priority !== undefined) {
    fields.push('priority = ?');
    values.push(patch.priority);
  }
  if (patch.due_date !== undefined) {
    fields.push('due_date = ?');
    values.push(patch.due_date || null);
  }
  if (patch.completed !== undefined) {
    fields.push('completed = ?');
    values.push(patch.completed ? 1 : 0);
  }
  fields.push(`updated_at = datetime('now')`);
  values.push(id, owner);
  getDb()
    .prepare(`UPDATE todos SET ${fields.join(', ')} WHERE id = ? AND owner = ?`)
    .run(...values);
  return getTodo(owner, id);
}

export function deleteTodo(owner: string, id: number): void {
  // Ensure ownership before delete
  getTodo(owner, id);
  getDb().prepare(`DELETE FROM todos WHERE id = ? AND owner = ?`).run(id, owner);
}

export function reorderTodos(owner: string, orderedIds: number[]): void {
  const db = getDb();
  const stmt = db.prepare(
    `UPDATE todos SET position = ?, updated_at = datetime('now') WHERE id = ? AND owner = ?`
  );
  const tx = db.transaction((ids: number[]) => {
    ids.forEach((id, idx) => stmt.run(idx, id, owner));
  });
  tx(orderedIds);
}

export function getStats(owner: string): { total: number; done: number; pending: number } {
  const row = getDb()
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS done
       FROM todos WHERE owner = ?`
    )
    .get(owner) as { total: number; done: number };
  const done = row.done ?? 0;
  return { total: row.total, done, pending: row.total - done };
}
