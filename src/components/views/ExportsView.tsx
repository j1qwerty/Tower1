'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { ExportedContentSnapshot, WorkspaceSnapshot } from '@/lib/types';
import { useWorkspace } from '@/lib/useWorkspace';
import { StudioShell } from '@/components/StudioShell';

export function ExportsView({
  initialSnapshot,
  initialExports,
}: {
  initialSnapshot: WorkspaceSnapshot;
  initialExports: { filename: string; sizeBytes: number; updatedAt: string }[];
}) {
  const { workspace, refresh, isRefreshing } = useWorkspace(initialSnapshot);
  const [exportsList, setExportsList] = useState(initialExports);
  const [latestSnapshot, setLatestSnapshot] = useState<{
    filename: string;
    snapshot: ExportedContentSnapshot;
  } | null>(null);
  const [importText, setImportText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const approvedEntities = workspace.entities.filter(
    (e) => e.status === 'accepted' || e.status === 'promoted',
  );
  const excludedEntities = workspace.entities.filter(
    (e) => e.status !== 'accepted' && e.status !== 'promoted',
  );

  async function refreshExports() {
    const res = await fetch('/api/exports', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setExportsList(data.exports || []);
    }
  }

  async function handleExportSnapshot() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/exports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'export_snapshot' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Snapshot export failed.');
        return;
      }
      setLatestSnapshot({ filename: data.filename, snapshot: data.snapshot });
      setImportText(JSON.stringify(data.snapshot, null, 2));
      setNotice(
        `Exported ${data.filename} (${data.snapshot.entities.length} approved entities, SHA-256 ${data.snapshot.contentHash.slice(0, 12)}...).`,
      );
      await refreshExports();
    } finally {
      setBusy(false);
    }
  }

  async function handleImportRoundTrip(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(importText);
    } catch {
      setError('Invalid JSON payload for snapshot import.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/exports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'import_snapshot', snapshot: parsed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Round-trip import rejected.');
        return;
      }
      setNotice(
        `Round-trip import succeeded: ${data.importedEntities} entities and ${data.importedRelations} canonical relations restored.`,
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  function downloadLatestJson() {
    if (!latestSnapshot) return;
    const blob = new Blob([JSON.stringify(latestSnapshot.snapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = latestSnapshot.filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <StudioShell
      sectionTitle="Exports, Validation & Settings"
      onRefresh={async () => {
        await refresh();
        await refreshExports();
      }}
      isRefreshing={isRefreshing}
      errorCount={workspace.validation.errorCount}
      primaryAction={
        <button
          type="button"
          disabled={busy}
          onClick={handleExportSnapshot}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export Approved Snapshot</span>
        </button>
      }
    >
      {notice && (
        <div role="status" className="mb-4 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline">Dismiss</button>
        </div>
      )}
      {error && (
        <div role="alert" className="mb-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="underline">Dismiss</button>
        </div>
      )}

      {/* Export Boundary & Integrity Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-6 lg:col-span-7">
          <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Approved Gameplay Content Snapshot
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Enforces the strict promotion boundary: only <code className="font-mono">accepted</code> or <code className="font-mono">promoted</code> entities and valid links enter the immutable JSON package. Drafts, deferred ideas, and rejected items are never exported.
                </p>
              </div>
              {workspace.validation.valid ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 border-y border-slate-200 py-3 font-mono text-xs tabular-nums dark:border-slate-800">
              <div>
                <div className="text-slate-500">Included (Approved)</div>
                <div className="mt-0.5 text-lg font-semibold text-emerald-700 dark:text-emerald-400">
                  {approvedEntities.length}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Excluded (Draft/Review)</div>
                <div className="mt-0.5 text-lg font-semibold text-slate-700 dark:text-slate-300">
                  {excludedEntities.length}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Validation Errors</div>
                <div className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {workspace.validation.errorCount}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleExportSnapshot}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Generate Immutable Snapshot</span>
              </button>
              {latestSnapshot && (
                <>
                  <button
                    type="button"
                    onClick={downloadLatestJson}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard?.writeText(JSON.stringify(latestSnapshot.snapshot, null, 2))
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </button>
                </>
              )}
            </div>

            {latestSnapshot && (
              <div className="mt-4">
                <div className="font-mono text-[11px] text-slate-500">
                  File: docs/temp/exports/{latestSnapshot.filename} · SHA-256: {latestSnapshot.snapshot.contentHash}
                </div>
                <pre className="mt-2 max-h-60 overflow-auto rounded border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  {JSON.stringify(latestSnapshot.snapshot, null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* Round-Trip Import (STU-16) */}
          <form
            onSubmit={handleImportRoundTrip}
            className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Upload className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Round-Trip Snapshot Import</span>
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Paste a validated Tower1 content snapshot JSON to restore entities and canonical relations transactionally while preserving IDs and schema version.
            </p>
            <textarea
              rows={8}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='{"schemaVersion":"1.0.0","entities":[...],"relations":[...]}'
              aria-label="Snapshot JSON for round-trip import"
              className="mt-3 w-full rounded-md border border-slate-300 bg-slate-50 p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={busy || !importText.trim()}
                className="rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
              >
                Validate & Import Snapshot
              </button>
            </div>
          </form>
        </section>

        {/* Right Column: Workspace Manifest, Safety Guarantees & Export Archive */}
        <aside className="space-y-6 lg:col-span-5">
          <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Persistence & Security Boundaries</span>
            </h2>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div>
                <dt className="text-slate-500">Canonical Data Root</dt>
                <dd className="font-mono text-slate-800 dark:text-slate-200">docs/temp/data/ (JSON files, no browser DB)</dd>
              </div>
              <div>
                <dt className="text-slate-500">Relationship Authority</dt>
                <dd className="font-mono text-slate-800 dark:text-slate-200">{workspace.manifest.relationshipAuthority} (reverse index derived)</dd>
              </div>
              <div>
                <dt className="text-slate-500">Write Safeguards</dt>
                <dd className="text-slate-700 dark:text-slate-300">
                  Atomic temp+fsync+rename writes, optimistic revision conflict checks (HTTP 409), transactional multi-file recovery journal, and symlink/traversal rejection.
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Schema / Studio Version</dt>
                <dd className="font-mono text-slate-800 dark:text-slate-200">
                  schema {workspace.manifest.schemaVersion} · studio {workspace.manifest.studioVersion}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="border-b border-slate-200 px-5 py-3 dark:border-slate-800">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Files in docs/temp/exports/ ({exportsList.length})
              </h2>
            </div>
            {exportsList.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No exported snapshots, art jobs, or doc patches yet.</p>
            ) : (
              <ul className="max-h-72 divide-y divide-slate-200 overflow-y-auto text-xs dark:divide-slate-800">
                {exportsList.map((f) => (
                  <li key={f.filename} className="flex items-center justify-between gap-2 px-5 py-2.5">
                    <span className="truncate font-mono text-slate-800 dark:text-slate-200">{f.filename}</span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500">
                      {(f.sizeBytes / 1024).toFixed(1)} KB
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </StudioShell>
  );
}
