import { NextRequest, NextResponse } from 'next/server';
import { createIdea, importSuggestionsBatch } from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body?.action === 'batch_import') {
      const created = importSuggestionsBatch(body.items);
      return NextResponse.json({ created }, { status: 201 });
    }
    const idea = createIdea(body);
    return NextResponse.json({ idea }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
