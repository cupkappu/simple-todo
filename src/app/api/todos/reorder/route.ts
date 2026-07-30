import { NextResponse } from 'next/server';
import { reorderTodos } from '@/lib/todos';

export const runtime = 'nodejs';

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
  const ids = (body as { ids?: unknown }).ids;
  if (!Array.isArray(ids) || !ids.every((v) => Number.isInteger(v))) {
    return NextResponse.json({ error: 'invalid_ids' }, { status: 400 });
  }
  reorderTodos(ids as number[]);
  return NextResponse.json({ ok: true });
}
