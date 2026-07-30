import { getDb, type Todo, type Priority } from './db';

export function listTodos(): Todo[] {
  const rows = getDb()
    .prepare(
      `SELECT * FROM todos ORDER BY completed ASC, position ASC, id ASC`
    )
    .all() as Todo[];
  return rows;
}

export function createTodo(input: {
  title: string;
  notes?: string | null;
  priority?: Priority;
  due_date?: string | null;
}): Todo {
  const db = getDb();
  const max = (db.prepare(`SELECT COALESCE(MAX(position), 0) AS m FROM todos`).get() as { m: number }).m;
  const stmt = db.prepare(
    `INSERT INTO todos (title, notes, priority, due_date, position)
     VALUES (?, ?, ?, ?, ?)`
  );
  const info = stmt.run(
    input.title.trim(),
    input.notes?.trim() || null,
    input.priority || 'medium',
    input.due_date || null,
    max + 1
  );
  return getTodo(Number(info.lastInsertRowid));
}

export function getTodo(id: number): Todo {
  const row = getDb().prepare(`SELECT * FROM todos WHERE id = ?`).get(id) as Todo | undefined;
  if (!row) throw new Error('Todo not found');
  return row;
}

export function updateTodo(
  id: number,
  patch: Partial<{
    title: string;
    notes: string | null;
    priority: Priority;
    due_date: string | null;
    completed: boolean;
  }>
): Todo {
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
  values.push(id);
  getDb()
    .prepare(`UPDATE todos SET ${fields.join(', ')} WHERE id = ?`)
    .run(...values);
  return getTodo(id);
}

export function deleteTodo(id: number): void {
  getDb().prepare(`DELETE FROM todos WHERE id = ?`).run(id);
}

export function reorderTodos(orderedIds: number[]): void {
  const db = getDb();
  const stmt = db.prepare(`UPDATE todos SET position = ?, updated_at = datetime('now') WHERE id = ?`);
  const tx = db.transaction((ids: number[]) => {
    ids.forEach((id, idx) => stmt.run(idx, id));
  });
  tx(orderedIds);
}

export function getStats(): { total: number; done: number; pending: number } {
  const row = getDb()
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS done
       FROM todos`
    )
    .get() as { total: number; done: number };
  const done = row.done ?? 0;
  return { total: row.total, done, pending: row.total - done };
}
