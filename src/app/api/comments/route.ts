import { NextRequest, NextResponse } from 'next/server';
import { addComment } from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const comment = addComment(body);
    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
