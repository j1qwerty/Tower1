'use client';

import { useEffect, useMemo, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BookOpen, Check, Download, FileText, Lock, Plus, Search, X } from 'lucide-react';
import type { WorkspaceSnapshot } from '@/lib/types';
import type { BaselineDocInfo } from '@/lib/server/studio-service';
import { useWorkspace } from '@/lib/useWorkspace';
import { StudioShell } from '@/components/StudioShell';
import { StatusText } from '@/components/ui/StatusText';

interface LoadedDoc {
  relativePath: string;
  content: string;
  headings: { level: number; text: string }[];
  isPromptArchive: boolean;
}

export function DocumentsView({
  initialSnapshot,
  initialDocs,
  initialDocContent,
}: {
  initialSnapshot: WorkspaceSnapshot;
  initialDocs: BaselineDocInfo[];
  initialDocContent: LoadedDoc;
}) {
  const { workspace, refresh, isRefreshing } = useWorkspace(initialSnapshot);
  const [search, setSearch] = useState('');
  const [activeDoc, setActiveDoc] = useState<LoadedDoc>(initialDocContent);
  const [loadingDoc, setLoadingDoc] = useState(false);

  // Proposal creation
  const [heading, setHeading] = useState(initialDocContent.headings[0]?.text || '# General');
  const [summary, setSummary] = useState('');
  const [proposedMarkdown, setProposedMarkdown] = useState('');
  const [rationale, setRationale] = useState('');

  // Exported patch preview
  const [exportedPatch, setExportedPatch] = useState<{ filename: string; markdownPatch: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setHeading(activeDoc.headings[0]?.text || '# General');
  }, [activeDoc.relativePath, activeDoc.headings]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialDocs.filter(
      (d) =>
        !q ||
        d.relativePath.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q),
    );
  }, [initialDocs, search]);

  const docProposals = useMemo(
    () => workspace.docProposals.filter((p) => p.docPath === activeDoc.relativePath),
    [workspace.docProposals, activeDoc.relativePath],
  );

  async function selectDoc(relPath: string) {
    setLoadingDoc(true);
    setError(null);
    try {
      const res = await fetch(`/api/docs?path=${encodeURIComponent(relPath)}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setActiveDoc(data);
      } else {
        setError(data.error || 'Could not load document.');
      }
    } finally {
      setLoadingDoc(false);
    }
  }

  async function handleSubmitProposal(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!summary.trim() || !proposedMarkdown.trim()) {
      setError('Proposal summary and Markdown text are required.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          docPath: activeDoc.relativePath,
          heading,
          summary: summary.trim(),
          proposedMarkdown: proposedMarkdown.trim(),
          rationale: rationale.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save proposal.');
        return;
      }
      setSummary('');
      setProposedMarkdown('');
      setRationale('');
      setNotice(`Saved proposal ${data.proposal.id} under docs/temp/data/doc-proposals/ (baseline doc untouched).`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleProposalStatus(id: string, revision: number, status: 'accepted' | 'rejected') {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_status', id, expectedRevision: revision, status }),
      });
      if (res.ok) {
        setNotice(`Updated proposal ${id} to ${status}.`);
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleExportPatch() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'export_patch' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Patch export failed.');
        return;
      }
      setExportedPatch({ filename: data.filename, markdownPatch: data.markdownPatch });
      setNotice(`Exported reviewed patch ${data.filename} (${data.proposalCount} accepted proposal(s)) without modifying baseline docs.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <StudioShell
      sectionTitle="Baseline Documents & Prompt Archive"
      onRefresh={refresh}
      isRefreshing={isRefreshing}
      errorCount={workspace.validation.errorCount}
      primaryAction={
        <button
          type="button"
          disabled={busy}
          onClick={handleExportPatch}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export Reviewed Patch</span>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Baseline Doc Tree */}
        <aside className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-3">
          <div className="border-b border-slate-200 p-3 dark:border-slate-800">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter baseline docs..."
                aria-label="Filter baseline documents"
                className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>
          <ul className="max-h-[700px] divide-y divide-slate-200 overflow-y-auto dark:divide-slate-800">
            {filteredDocs.map((doc) => {
              const active = activeDoc.relativePath === doc.relativePath;
              return (
                <li key={doc.relativePath}>
                  <button
                    type="button"
                    onClick={() => selectDoc(doc.relativePath)}
                    className={`flex w-full items-start gap-2 px-3.5 py-2.5 text-left text-xs transition-colors ${
                      active
                        ? 'bg-blue-50/70 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {doc.isPromptArchive ? (
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                    ) : (
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate font-medium">{doc.title}</div>
                      <div className="truncate font-mono text-[11px] text-slate-500">
                        docs/{doc.relativePath}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Center Baseline Markdown Viewer */}
        <article className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 text-xs dark:border-slate-800">
            <span className="flex items-center gap-1.5 font-mono text-slate-600 dark:text-slate-300">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>docs/{activeDoc.relativePath}</span>
            </span>
            <span className="font-medium text-slate-500 dark:text-slate-400">
              {activeDoc.isPromptArchive ? 'Verbatim Archive · Read-Only' : 'Baseline Reference · Read-Only'}
            </span>
          </div>

          {activeDoc.headings.length > 1 && (
            <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Table of Contents
              </div>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {activeDoc.headings.map((h, i) => (
                  <li key={i} style={{ paddingLeft: `${(h.level - 1) * 10}px` }}>
                    {h.text.replace(/^#+\s*/, '')}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {loadingDoc ? (
            <p className="py-12 text-center text-sm text-slate-500">Loading document...</p>
          ) : (
            <div className="studio-markdown mt-5 text-sm text-slate-800 dark:text-slate-200">
              <Markdown remarkPlugins={[remarkGfm]}>{activeDoc.content}</Markdown>
            </div>
          )}
        </article>

        {/* Right Heading-Linked Proposals & Patch Export */}
        <aside className="space-y-4 lg:col-span-4">
          <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Propose Document Update
            </h2>
            {activeDoc.isPromptArchive ? (
              <p className="mt-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                <code className="font-mono">docs/prompt.md</code> preserves exact original user prompts verbatim. Rewrite proposals are disabled here by design.
              </p>
            ) : (
              <form onSubmit={handleSubmitProposal} className="mt-3 space-y-3">
                <div>
                  <label htmlFor="prop-heading" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Target Heading
                  </label>
                  <select
                    id="prop-heading"
                    value={heading}
                    onChange={(e) => setHeading(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {activeDoc.headings.length > 0 ? (
                      activeDoc.headings.map((h, idx) => (
                        <option key={idx} value={h.text}>{h.text}</option>
                      ))
                    ) : (
                      <option value="# General"># General</option>
                    )}
                  </select>
                </div>
                <div>
                  <label htmlFor="prop-summary" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Change Summary *
                  </label>
                  <input
                    id="prop-summary"
                    type="text"
                    required
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Clarify enemy counterplay rule..."
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="prop-md" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Proposed Markdown Addition *
                  </label>
                  <textarea
                    id="prop-md"
                    rows={4}
                    required
                    value={proposedMarkdown}
                    onChange={(e) => setProposedMarkdown(e.target.value)}
                    placeholder="- New rule bullet or markdown paragraph..."
                    className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="prop-rationale" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Rationale
                  </label>
                  <input
                    id="prop-rationale"
                    type="text"
                    value={rationale}
                    onChange={(e) => setRationale(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Draft Proposal</span>
                </button>
              </form>
            )}
          </section>

          {/* Existing Proposals for Current Doc */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Proposals for {activeDoc.relativePath} ({docProposals.length})
            </h2>
            {docProposals.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No proposals linked to this document yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {docProposals.map((p) => (
                  <li key={p.id} className="rounded-md border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-slate-500">{p.id} · rev {p.revision}</span>
                      <StatusText status={p.status} />
                    </div>
                    <div className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{p.summary}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">{p.heading}</div>
                    <pre className="mt-2 overflow-x-auto rounded bg-slate-50 p-2 font-mono text-[11px] text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                      {p.proposedMarkdown}
                    </pre>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleProposalStatus(p.id, p.revision, 'accepted')}
                        className="inline-flex items-center gap-1 rounded border border-emerald-600/30 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Accept for Patch</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleProposalStatus(p.id, p.revision, 'rejected')}
                        className="inline-flex items-center gap-1 rounded border border-red-600/30 px-2 py-1 text-[11px] font-medium text-red-700 dark:text-red-400"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {exportedPatch && (
            <section className="rounded-lg border border-blue-200 bg-white p-4 dark:border-blue-900/60 dark:bg-[#111827]">
              <div className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                docs/temp/exports/{exportedPatch.filename}
              </div>
              <pre className="mt-2 max-h-56 overflow-auto rounded bg-slate-50 p-2.5 font-mono text-[11px] text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                {exportedPatch.markdownPatch}
              </pre>
            </section>
          )}
        </aside>
      </div>
    </StudioShell>
  );
}
