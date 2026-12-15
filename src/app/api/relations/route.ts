import { NextRequest, NextResponse } from 'next/server';
import { createRelation, deleteRelation } from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const relation = createRelation(body);
    return NextResponse.json({ relation }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Relation id query parameter is required.' }, { status: 400 });
    }
    deleteRelation(id);
    return NextResponse.json({ deletedId: id });
  } catch (err) {
    return handleApiError(err);
  }
}
