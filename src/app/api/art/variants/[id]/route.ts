import { NextRequest, NextResponse } from 'next/server';
import { reviewArtVariant } from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const result = reviewArtVariant(
      id,
      Number(body.expectedRevision),
      body.decision,
      body.comment || '',
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
