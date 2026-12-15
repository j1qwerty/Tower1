import { NextRequest, NextResponse } from 'next/server';
import { importArtVariant } from '@/lib/server/studio-service';
import { handleApiError } from '@/lib/server/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const entityId = String(formData.get('entityId') || '');
    const jobId = String(formData.get('jobId') || 'MANUAL-IMPORT');
    const artStyleId = formData.get('artStyleId') ? String(formData.get('artStyleId')) : undefined;
    const prompt = String(formData.get('prompt') || '');
    const provenance = String(formData.get('provenance') || '');
    const notes = String(formData.get('notes') || '');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Image file upload is required.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const variant = importArtVariant(
      {
        entityId,
        jobId,
        artStyleId,
        filename: file.name,
        mimeType: file.type,
        prompt,
        provenance,
        notes,
      },
      buffer,
    );

    return NextResponse.json({ variant }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
