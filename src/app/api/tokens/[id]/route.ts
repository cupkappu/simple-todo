import { NextResponse } from 'next/server';
import { requireHumanUser, errorResponse, HttpError } from '@/lib/auth';
import { revokeApiToken } from '@/lib/tokens';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface RouteContext {
  params: { id: string };
}

/** Revoke one of the caller's own tokens by id. */
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const owner = requireHumanUser();
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpError(400, 'invalid_id');
    }
    if (!revokeApiToken(owner, id)) {
      throw new HttpError(404, 'not_found');
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
