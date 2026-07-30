import { NextResponse } from 'next/server';
import { reorderTodos } from '@/lib/todos';
import { requireUser, errorResponse } from '@/lib/auth';

export const runtime = 'nodejs';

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
    const ids = (body as { ids?: unknown }).ids;
    if (!Array.isArray(ids) || !ids.every((v) => Number.isInteger(v))) {
      return NextResponse.json({ error: 'invalid_ids' }, { status: 400 });
    }
    reorderTodos(owner, ids as number[]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
