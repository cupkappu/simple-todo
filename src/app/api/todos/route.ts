import { NextResponse } from 'next/server';
import { listTodos, createTodo, getStats } from '@/lib/todos';
import { parsePriority, parseDate, parseString, parseTagList } from '@/lib/validate';
import { requireUser, errorResponse } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  try {
    const owner = requireUser();
    const url = new URL(req.url);
    const tagFilter = parseTagList(url.searchParams.get('tags') ?? '');
    const todos = listTodos(owner, tagFilter);
    const stats = getStats(owner);
    return NextResponse.json({ todos, stats });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const owner = requireUser();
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
    const emoji = parseString(b.emoji, 100);
    const tags = parseTagList(b.tags).slice(0, 12); // hard cap on tags per todo
    const todo = createTodo(owner, {
      title,
      notes,
      emoji,
      tags,
      priority: parsePriority(b.priority),
      due_date: parseDate(b.due_date),
    });
    return NextResponse.json(todo, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
