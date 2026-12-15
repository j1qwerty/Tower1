import { NextResponse } from 'next/server';
import {
  ConflictError,
  DependencyError,
  NotFoundError,
  ValidationInputError,
} from './fs-store';
import { PathSecurityError } from './paths';

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof ConflictError) {
    return NextResponse.json(
      {
        error: err.message,
        code: 'REVISION_CONFLICT',
        expectedRevision: err.expectedRevision,
        actualRevision: err.actualRevision,
        currentRecord: err.currentRecord,
      },
      { status: 409 },
    );
  }
  if (err instanceof DependencyError) {
    return NextResponse.json(
      {
        error: err.message,
        code: 'REFERENCED_RECORD',
        referencingIds: err.referencingIds,
      },
      { status: 409 },
    );
  }
  if (err instanceof PathSecurityError) {
    return NextResponse.json({ error: err.message, code: 'PATH_SECURITY' }, { status: 400 });
  }
  if (err instanceof ValidationInputError) {
    return NextResponse.json({ error: err.message, code: 'VALIDATION_ERROR' }, { status: 400 });
  }
  if (err instanceof NotFoundError) {
    return NextResponse.json({ error: err.message, code: 'NOT_FOUND' }, { status: 404 });
  }
  const message = err instanceof Error ? err.message : 'Internal server error';
  return NextResponse.json({ error: message, code: 'INTERNAL_ERROR' }, { status: 500 });
}
