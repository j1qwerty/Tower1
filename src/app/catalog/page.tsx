import { Suspense } from 'react';
import { getWorkspaceSnapshot } from '@/lib/server/studio-service';
import { CatalogView } from '@/components/views/CatalogView';

export const dynamic = 'force-dynamic';

export default function CatalogPage() {
  const snapshot = getWorkspaceSnapshot();
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading catalog...</div>}>
      <CatalogView initialSnapshot={snapshot} />
    </Suspense>
  );
}
