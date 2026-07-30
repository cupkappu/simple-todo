import { NextResponse } from 'next/server';
import { listTodos, createTodo, getStats } from '@/lib/todos';
import { parsePriority, parseDate, parseString } from '@/lib/validate';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const todos = listTodos();
  const stats = getStats();
  return NextResponse.json({ todos, stats });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const title = parseString(b.title, 200);
  if (!title || !title.trim()) {
    return NextResponse.json({ error: 'title_required' }, { status: 400 });
  }
  const notes = parseString(b.notes, 5000);
  const todo = createTodo({
    title,
    notes,
    priority: parsePriority(b.priority),
    due_date: parseDate(b.due_date),
  });
  return NextResponse.json(todo, { status: 201 });
}
