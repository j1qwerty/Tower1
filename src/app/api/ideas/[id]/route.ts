import { NextRequest, NextResponse } from 'next/server';
import { reviewIdea, updateIdea } from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const { expectedRevision, ...patch } = body;
    const idea = updateIdea(id, Number(expectedRevision), patch);
    return NextResponse.json({ idea });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const result = reviewIdea(id, Number(body.expectedRevision), body.action, {
      actor: body.actor,
      comment: body.comment,
      subProposalId: body.subProposalId,
      subProposalStatus: body.subProposalStatus,
      targetEntityType: body.targetEntityType,
    });
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
