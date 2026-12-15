import { getWorkspaceSnapshot } from '@/lib/server/studio-service';
import { DashboardView } from '@/components/views/DashboardView';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const snapshot = getWorkspaceSnapshot();
  return <DashboardView initialSnapshot={snapshot} />;
}
