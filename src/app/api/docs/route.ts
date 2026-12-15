import { NextRequest, NextResponse } from 'next/server';
import {
  createDocProposal,
  exportDocPatch,
  listBaselineDocs,
  readBaselineDoc,
  updateDocProposalStatus,
} from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const docPath = req.nextUrl.searchParams.get('path');
    if (docPath) {
      const doc = readBaselineDoc(docPath);
      return NextResponse.json(doc, { headers: { 'Cache-Control': 'no-store' } });
    }
    const docs = listBaselineDocs();
    return NextResponse.json({ docs }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.action === 'export_patch') {
      const result = exportDocPatch(body.proposalIds);
      return NextResponse.json(result, { status: 201 });
    }
    if (body.action === 'update_status') {
      const proposal = updateDocProposalStatus(
        body.id,
        Number(body.expectedRevision),
        body.status,
      );
      return NextResponse.json({ proposal });
    }
    const proposal = createDocProposal(body);
    return NextResponse.json({ proposal }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
