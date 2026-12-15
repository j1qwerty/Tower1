import { NextRequest, NextResponse } from 'next/server';
import { archiveOrDeleteEntity, updateEntity } from '@/lib/server/studio-service';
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
    const entity = updateEntity(id, Number(expectedRevision), patch);
    return NextResponse.json({ entity });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const result = archiveOrDeleteEntity(
      id,
      Number(body.expectedRevision),
      body.mode === 'hard_delete' ? 'hard_delete' : 'archive',
      Boolean(body.forceResolveDeps),
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
