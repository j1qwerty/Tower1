import { Suspense } from 'react';
import { getWorkspaceSnapshot } from '@/lib/server/studio-service';
import { IdeasView } from '@/components/views/IdeasView';

export const dynamic = 'force-dynamic';

export default function IdeasPage() {
  const snapshot = getWorkspaceSnapshot();
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading ideas workspace...</div>}>
      <IdeasView initialSnapshot={snapshot} />
    </Suspense>
  );
}
