import { NextRequest, NextResponse } from 'next/server';
import { readValidatedConceptImage } from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ entityId: string; filename: string }> },
) {
  try {
    const { entityId, filename } = await context.params;
    const { buffer, mimeType } = readValidatedConceptImage(entityId, filename);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': 'no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
