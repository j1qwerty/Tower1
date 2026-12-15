import { NextResponse } from 'next/server';
import { getWorkspaceSnapshot } from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const snapshot = getWorkspaceSnapshot();
    return NextResponse.json(snapshot, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
