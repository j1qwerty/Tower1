import { getWorkspaceSnapshot, listExports } from '@/lib/server/studio-service';
import { ExportsView } from '@/components/views/ExportsView';

export const dynamic = 'force-dynamic';

export default function ExportsPage() {
  const snapshot = getWorkspaceSnapshot();
  const exportsList = listExports();
  return <ExportsView initialSnapshot={snapshot} initialExports={exportsList} />;
}
