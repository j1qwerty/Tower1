import { NextRequest, NextResponse } from 'next/server';
import {
  exportApprovedSnapshot,
  importSnapshotRoundTrip,
  listExports,
} from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const exportsList = listExports();
    return NextResponse.json({ exports: exportsList }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.mode === 'import_snapshot') {
      const result = importSnapshotRoundTrip(body.snapshot);
      return NextResponse.json(result);
    }
    const result = exportApprovedSnapshot();
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
