import { NextRequest, NextResponse } from 'next/server';
import { combineArtStyles, updateArtStyleState } from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.action === 'combine') {
      const style = combineArtStyles(body.sourceIds, body.name, body.summary || '');
      return NextResponse.json({ style }, { status: 201 });
    }
    const style = updateArtStyleState(
      body.id,
      Number(body.expectedRevision),
      body.styleState,
      body.comment,
    );
    return NextResponse.json({ style });
  } catch (err) {
    return handleApiError(err);
  }
}
