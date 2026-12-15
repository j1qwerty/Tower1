import { getWorkspaceSnapshot } from '@/lib/server/studio-service';
import { GraphView } from '@/components/views/GraphView';

export const dynamic = 'force-dynamic';

export default function GraphPage() {
  const snapshot = getWorkspaceSnapshot();
  return <GraphView initialSnapshot={snapshot} />;
}
