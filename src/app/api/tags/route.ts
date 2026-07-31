import { NextResponse } from 'next/server';
import { listOwnerTags } from '@/lib/db';
import { requireUser, errorResponse } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const owner = requireUser();
    const tags = listOwnerTags(owner);
    return NextResponse.json({ tags });
  } catch (e) {
    return errorResponse(e);
  }
}
