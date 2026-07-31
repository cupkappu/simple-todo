import type { Todo, Stats, Priority } from './types';

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

export async function fetchTodos(tagFilter?: string[]): Promise<{ todos: Todo[]; stats: Stats }> {
  const url =
    tagFilter && tagFilter.length > 0
      ? `/api/todos?tags=${encodeURIComponent(tagFilter.join(','))}`
      : '/api/todos';
  const res = await fetch(url, { cache: 'no-store' });
  return json(res);
}

export type OwnerTag = { name: string; count: number };

export async function fetchTags(): Promise<{ tags: OwnerTag[] }> {
  const res = await fetch('/api/tags', { cache: 'no-store' });
  return json(res);
}

export async function createTodoApi(input: {
  title: string;
  notes?: string | null;
  emoji?: string | null;
  tags?: string[];
  priority?: Priority;
  due_date?: string | null;
}): Promise<Todo> {
  const res = await fetch('/api/todos', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
  return json(res);
}

export async function updateTodoApi(
  id: number,
  patch: Partial<{
    title: string;
    notes: string | null;
    emoji: string | null;
    tags: string[];
    priority: Priority;
    due_date: string | null;
    completed: boolean;
  }>
): Promise<Todo> {
  const res = await fetch(`/api/todos/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(patch),
  });
  return json(res);
}

export async function deleteTodoApi(id: number): Promise<void> {
  const res = await fetch(`/api/todos/${id}`, { method: 'DELETE' });
  await json(res);
}

export async function reorderTodosApi(ids: number[]): Promise<void> {
  const res = await fetch('/api/todos/reorder', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ids }),
  });
  await json(res);
}
