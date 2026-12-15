import { Suspense } from 'react';
import { getWorkspaceSnapshot } from '@/lib/server/studio-service';
import { VisualsView } from '@/components/views/VisualsView';

export const dynamic = 'force-dynamic';

export default function VisualsPage() {
  const snapshot = getWorkspaceSnapshot();
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading visual exploration board...</div>}>
      <VisualsView initialSnapshot={snapshot} />
    </Suspense>
  );
}
