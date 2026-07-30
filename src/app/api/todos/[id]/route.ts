import { NextResponse } from 'next/server';
import { getTodo, updateTodo, deleteTodo } from '@/lib/todos';
import { parsePriority, parseDate, parseString } from '@/lib/validate';

export const runtime = 'nodejs';

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const id = parseId(ctx.params.id);
  if (!id) return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
  try {
    return NextResponse.json(getTodo(id));
  } catch {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
}

export async function PUT(req: Request, ctx: { params: { id: string } }) {
  const id = parseId(ctx.params.id);
  if (!id) return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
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
  try {
    const updated = updateTodo(id, {
      ...(b.title !== undefined ? { title: parseString(b.title, 200) ?? '' } : {}),
      ...(b.notes !== undefined ? { notes: parseString(b.notes, 5000) } : {}),
      ...(b.priority !== undefined ? { priority: parsePriority(b.priority) } : {}),
      ...(b.due_date !== undefined ? { due_date: parseDate(b.due_date) } : {}),
      ...(b.completed !== undefined ? { completed: Boolean(b.completed) } : {}),
    });
    return NextResponse.json(updated);
  } catch (e) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
}

export async function DELETE(_req: Request, ctx: { params: { id: string } }) {
  const id = parseId(ctx.params.id);
  if (!id) return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
  deleteTodo(id);
  return NextResponse.json({ ok: true });
}
