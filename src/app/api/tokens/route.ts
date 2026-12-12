import { NextResponse } from 'next/server';
import { requireHumanUser, errorResponse } from '@/lib/auth';
import { createApiToken, listApiTokens } from '@/lib/tokens';
import { parseString } from '@/lib/validate';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** List the caller's own tokens. Secrets are never returned. */
export async function GET() {
  try {
    const owner = requireHumanUser();
    return NextResponse.json({ tokens: listApiTokens(owner) });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Mint a token owned by the caller. The plaintext value is shown once. */
export async function POST(req: Request) {
  try {
    const owner = requireHumanUser();
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const name = parseString((body as Record<string, unknown> | null)?.name, 60) ?? '';
    return NextResponse.json(createApiToken(owner, name), { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
