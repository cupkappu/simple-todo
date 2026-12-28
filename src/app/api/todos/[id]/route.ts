import { NextResponse } from 'next/server';
import { getTodo, updateTodo, deleteTodo } from '@/lib/todos';
import { parseTodoPatch } from '@/lib/todoPatch';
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

function isJsonContentType(value: string | null): boolean {
  if (!value) return false;
  const mediaType = value.split(';', 1)[0].trim().toLowerCase();
  return (
    mediaType === 'application/json' ||
    (mediaType.startsWith('application/') && mediaType.endsWith('+json'))
  );
}

async function patchTodo(req: Request, ctx: { params: { id: string } }) {
  try {
    const owner = requireUser();
    const id = parseId(ctx.params.id);
    if (!id) return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
    if (!isJsonContentType(req.headers.get('content-type'))) {
      return NextResponse.json({ error: 'unsupported_media_type' }, { status: 415 });
    }
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
    }
    const parsed = parseTodoPatch(body);
    if (!parsed.ok) {
      return NextResponse.json(parsed.error, { status: 400 });
    }
    const updated = updateTodo(owner, id, parsed.patch);
    return NextResponse.json(updated);
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: Request, ctx: { params: { id: string } }) {
  return patchTodo(req, ctx);
}

/** PUT is kept as an alias of PATCH for existing clients. */
export async function PUT(req: Request, ctx: { params: { id: string } }) {
  return patchTodo(req, ctx);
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
