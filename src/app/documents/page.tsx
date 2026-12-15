import {
  getWorkspaceSnapshot,
  listBaselineDocs,
  readBaselineDoc,
} from '@/lib/server/studio-service';
import { DocumentsView } from '@/components/views/DocumentsView';

export const dynamic = 'force-dynamic';

export default function DocumentsPage() {
  const snapshot = getWorkspaceSnapshot();
  const docs = listBaselineDocs();
  const defaultPath = docs.find((d) => d.relativePath === 'prompt.md')?.relativePath || docs[0]?.relativePath || 'README.md';
  const initialDoc = readBaselineDoc(defaultPath);
  return (
    <DocumentsView
      initialSnapshot={snapshot}
      initialDocs={docs}
      initialDocContent={initialDoc}
    />
  );
}
