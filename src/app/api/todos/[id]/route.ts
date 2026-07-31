import { NextResponse } from 'next/server';
import { getTodo, updateTodo, deleteTodo } from '@/lib/todos';
import { parsePriority, parseDate, parseString, parseTagList } from '@/lib/validate';
import { requireUser, errorResponse } from '@/lib/auth';

export const runtime = 'nodejs';

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  try {
    const owner = requireUser();
    const id = parseId(ctx.params.id);
    if (!id) return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
    return NextResponse.json(getTodo(owner, id));
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(req: Request, ctx: { params: { id: string } }) {
  try {
    const owner = requireUser();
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
    const updated = updateTodo(owner, id, {
      ...(b.title !== undefined ? { title: parseString(b.title, 200) ?? '' } : {}),
      ...(b.notes !== undefined ? { notes: parseString(b.notes, 5000) } : {}),
      ...(b.emoji !== undefined ? { emoji: parseString(b.emoji, 100) } : {}),
      ...(b.priority !== undefined ? { priority: parsePriority(b.priority) } : {}),
      ...(b.due_date !== undefined ? { due_date: parseDate(b.due_date) } : {}),
      ...(b.completed !== undefined ? { completed: Boolean(b.completed) } : {}),
      ...(b.tags !== undefined ? { tags: parseTagList(b.tags).slice(0, 12) } : {}),
    });
    return NextResponse.json(updated);
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: { params: { id: string } }) {
  try {
    const owner = requireUser();
    const id = parseId(ctx.params.id);
    if (!id) return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
    deleteTodo(owner, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
