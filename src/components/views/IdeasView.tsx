'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Archive,
  ArrowUpRight,
  Check,
  Clock,
  Edit3,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import type { EntityCategory, IdeaRecord, RecordStatus, WorkspaceSnapshot } from '@/lib/types';
import { ENTITY_CATEGORIES } from '@/lib/types';
import { useWorkspace } from '@/lib/useWorkspace';
import { StudioShell } from '@/components/StudioShell';
import { StatusText } from '@/components/ui/StatusText';
import { ConflictDialog, type ConflictState } from '@/components/ui/ConflictDialog';

const STATUS_FILTERS: { id: 'all' | RecordStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'under_review', label: 'Under Review' },
  { id: 'draft', label: 'Draft' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'revision_requested', label: 'Changes' },
  { id: 'deferred', label: 'Deferred' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'promoted', label: 'Promoted' },
];

const SAMPLE_BATCH_JSON = JSON.stringify(
  [
    {
      title: 'Magnetic Crab Disrupter',
      category: 'tower',
      summary: 'Armored coastal crustacean carrying an electromagnet that stalls rogue utility bots.',
      description: 'Emits a short-range magnetic pulse interrupting sapper siege animations.',
      gameplayPurpose: 'Dedicated robot counterplay for mid-campaign industrial camps.',
      advantages: ['Stuns sappers before barricade breaches', 'Readable arc lightning tell'],
      disadvantages: ['Minimal effect on organic insect swarms'],
      complexity: 'medium',
      playabilityImpact: 'high',
      author: 'agent:design-explorer',
      source: 'assistant',
      subProposals: [
        { id: 'SP-CRAB-1', title: '1.2s EMP interrupt against robots', detail: 'Resets sapper attack windup.', status: 'pending' },
        { id: 'SP-CRAB-2', title: 'Scrap magnet passive aura', detail: 'Pulls nearby dropped scrap toward player.', status: 'pending' },
      ],
    },
  ],
  null,
  2,
);

export function IdeasView({ initialSnapshot }: { initialSnapshot: WorkspaceSnapshot }) {
  const { workspace, refresh, isRefreshing } = useWorkspace(initialSnapshot);
  const searchParams = useSearchParams();
  const initialSelected = searchParams.get('select') || workspace.ideas[0]?.id || null;

  const [selectedId, setSelectedId] = useState<string | null>(initialSelected);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RecordStatus>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'user' | 'assistant'>('all');

  const [showNewModal, setShowNewModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<EntityCategory | 'general'>('tower');
  const [newSummary, setNewSummary] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPurpose, setNewPurpose] = useState('');
  const [newVisualBrief, setNewVisualBrief] = useState('');
  const [newNeedsVisual, setNewNeedsVisual] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Edit state
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editVisualBrief, setEditVisualBrief] = useState('');

  // Batch import state
  const [batchJson, setBatchJson] = useState(SAMPLE_BATCH_JSON);
  const [importError, setImportError] = useState<string | null>(null);

  // Comment & Review feedback state
  const [reviewComment, setReviewComment] = useState('');
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState<ConflictState | null>(null);

  const filteredIdeas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.ideas.filter((idea) => {
      if (statusFilter !== 'all' && idea.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && idea.source !== sourceFilter) return false;
      if (q) {
        const hay = `${idea.id} ${idea.title} ${idea.summary} ${idea.category} ${idea.author}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [workspace.ideas, search, statusFilter, sourceFilter]);

  const activeIdea: IdeaRecord | null =
    workspace.ideas.find((i) => i.id === selectedId) || filteredIdeas[0] || null;

  const activeComments = useMemo(
    () =>
      activeIdea
        ? workspace.comments.filter((c) => c.targetId === activeIdea.id)
        : [],
    [workspace.comments, activeIdea],
  );

  const activeReviews = useMemo(
    () =>
      activeIdea
        ? workspace.reviews.filter((r) => r.targetId === activeIdea.id)
        : [],
    [workspace.reviews, activeIdea],
  );

  function openEditMode(idea: IdeaRecord) {
    setEditTitle(idea.title);
    setEditSummary(idea.summary);
    setEditDescription(idea.description);
    setEditVisualBrief(idea.visualBrief);
    setIsEditing(true);
    setActionError(null);
  }

  async function handleCreateIdea(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!newTitle.trim() || !newSummary.trim()) {
      setFormError('Title and summary are required.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory,
          summary: newSummary.trim(),
          description: newDescription.trim(),
          gameplayPurpose: newPurpose.trim(),
          visualBrief: newVisualBrief.trim(),
          needsVisualExploration: newNeedsVisual,
          source: 'user',
          author: 'user',
          status: 'draft',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Failed to create idea.');
        return;
      }
      setShowNewModal(false);
      setNewTitle('');
      setNewSummary('');
      setNewDescription('');
      setNewPurpose('');
      setNewVisualBrief('');
      setSelectedId(data.idea.id);
      setActionNotice(`Created ${data.idea.id} on disk.`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(forceRevision?: number) {
    if (!activeIdea) return;
    setBusy(true);
    setActionError(null);
    try {
      const expectedRevision = forceRevision ?? activeIdea.revision;
      const res = await fetch(`/api/ideas/${encodeURIComponent(activeIdea.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedRevision,
          title: editTitle.trim(),
          summary: editSummary.trim(),
          description: editDescription.trim(),
          visualBrief: editVisualBrief.trim(),
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.code === 'REVISION_CONFLICT') {
        setConflict({
          recordId: activeIdea.id,
          expectedRevision: data.expectedRevision,
          actualRevision: data.actualRevision,
          message: data.error,
          currentRecord: data.currentRecord,
        });
        return;
      }
      if (!res.ok) {
        setActionError(data.error || 'Failed to save changes.');
        return;
      }
      setConflict(null);
      setIsEditing(false);
      setActionNotice(`Saved ${activeIdea.id} (rev ${data.idea.revision}).`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewAction(
    action: string,
    extra: Record<string, unknown> = {},
  ) {
    if (!activeIdea) return;
    setActionError(null);
    setActionNotice(null);
    if (action === 'request_changes' && !reviewComment.trim()) {
      setActionError('Enter a comment below explaining the requested changes first.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/ideas/${encodeURIComponent(activeIdea.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedRevision: activeIdea.revision,
          action,
          comment: reviewComment.trim() || undefined,
          ...extra,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.code === 'REVISION_CONFLICT') {
        setConflict({
          recordId: activeIdea.id,
          expectedRevision: data.expectedRevision,
          actualRevision: data.actualRevision,
          message: data.error,
          currentRecord: data.currentRecord,
        });
        return;
      }
      if (!res.ok) {
        setActionError(data.error || 'Review action failed.');
        return;
      }
      setReviewComment('');
      if (data.createdEntity) {
        setActionNotice(
          `Promoted ${activeIdea.id} to catalog entity ${data.createdEntity.id} (${data.createdEntity.name}).`,
        );
      } else {
        setActionNotice(`Applied "${action}" to ${activeIdea.id} (rev ${data.idea.revision}).`);
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeIdea || !reviewComment.trim()) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetId: activeIdea.id,
          targetKind: 'idea',
          body: reviewComment.trim(),
          author: 'user',
        }),
      });
      if (res.ok) {
        setReviewComment('');
        setActionNotice(`Added comment to ${activeIdea.id}.`);
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleBatchImport(e: React.FormEvent) {
    e.preventDefault();
    setImportError(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(batchJson);
    } catch {
      setImportError('Invalid JSON syntax. Provide an array of suggestion objects.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'batch_import', items: parsed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error || 'Batch import failed.');
        return;
      }
      setShowImportModal(false);
      setSelectedId(data.created[0]?.id || selectedId);
      setActionNotice(`Imported ${data.created.length} assistant suggestion(s) into docs/temp/data/ideas/.`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const pendingCount = workspace.ideas.filter(
    (i) => i.status === 'under_review' || i.status === 'revision_requested',
  ).length;

  return (
    <StudioShell
      sectionTitle="Ideas & Suggestions"
      onRefresh={refresh}
      isRefreshing={isRefreshing}
      errorCount={workspace.validation.errorCount}
      pendingReviewCount={pendingCount}
      primaryAction={
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setShowNewModal(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Idea</span>
        </button>
      }
    >
      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ideas, IDs, categories, or authors..."
              aria-label="Search ideas and suggestions"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900">
              {(['all', 'user', 'assistant'] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSourceFilter(src)}
                  className={`rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                    sourceFilter === src
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {src === 'all' ? 'All Sources' : src}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setImportError(null);
                setShowImportModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import Suggestions</span>
            </button>
          </div>
        </div>

        {/* Segmented Status Filter */}
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter ideas by status">
          {STATUS_FILTERS.map((f) => {
            const count =
              f.id === 'all'
                ? workspace.ideas.length
                : workspace.ideas.filter((i) => i.status === f.id).length;
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                {f.label} <span className="ml-1 font-mono opacity-75 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {actionNotice && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <span>{actionNotice}</span>
          <button type="button" onClick={() => setActionNotice(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}
      {actionError && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Master-Detail Split */}
      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List */}
        <section
          aria-label="Ideas list"
          className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-5"
        >
          {filteredIdeas.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No ideas match the active filter.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredIdeas.map((idea) => {
                const isSelected = activeIdea?.id === idea.id;
                return (
                  <li key={idea.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(idea.id);
                        setIsEditing(false);
                        setActionError(null);
                      }}
                      className={`block w-full px-4 py-3.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70 dark:bg-blue-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          {idea.id} · rev {idea.revision}
                        </span>
                        <StatusText status={idea.status} />
                      </div>
                      <div className="mt-1 font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {idea.title}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                        {idea.summary}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{idea.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{idea.author}</span>
                        {idea.subProposals.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{idea.subProposals.length} sub-proposals</span>
                          </>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right Detail Panel */}
        <section
          aria-label="Selected idea details"
          className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] lg:col-span-7"
        >
          {!activeIdea ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Select an idea from the list or create a new one.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header & Review Actions */}
              <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{activeIdea.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>rev {activeIdea.revision}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeIdea.source} ({activeIdea.author})</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeIdea.category}</span>
                  </div>
                  <StatusText status={activeIdea.status} />
                </div>

                {isEditing ? (
                  <div className="mt-4 space-y-3">
                    <div>
                      <label htmlFor="edit-idea-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Title
                      </label>
                      <input
                        id="edit-idea-title"
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-idea-summary" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Summary
                      </label>
                      <textarea
                        id="edit-idea-summary"
                        rows={2}
                        value={editSummary}
                        onChange={(e) => setEditSummary(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-idea-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Detailed Description
                      </label>
                      <textarea
                        id="edit-idea-desc"
                        rows={3}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-idea-brief" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Visual Brief
                      </label>
                      <textarea
                        id="edit-idea-brief"
                        rows={2}
                        value={editVisualBrief}
                        onChange={(e) => setEditVisualBrief(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSaveEdit()}
                        className="rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        Save Revision
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                      {activeIdea.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {activeIdea.summary}
                    </p>
                  </>
                )}

                {/* Accessible Review Action Toolbar */}
                {!isEditing && (
                  <div className="mt-4 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Suggestion review actions">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReviewAction('accept')}
                      aria-label={`Accept ${activeIdea.title}`}
                      title="Accept this idea"
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReviewAction('reject')}
                      aria-label={`Reject ${activeIdea.title}`}
                      title="Reject this idea (preserved in history)"
                      className="inline-flex items-center gap-1.5 rounded-md border border-red-600/40 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReviewAction('request_changes')}
                      aria-label={`Request changes on ${activeIdea.title}`}
                      title="Request revision with a comment"
                      className="inline-flex items-center gap-1.5 rounded-md border border-amber-600/40 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-50 dark:text-amber-300 dark:hover:bg-amber-950/40"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Request Changes</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReviewAction('defer')}
                      aria-label={`Defer ${activeIdea.title}`}
                      title="Defer for a later milestone"
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Defer</span>
                    </button>
                    {(activeIdea.status === 'accepted' || activeIdea.status === 'under_review' || activeIdea.status === 'draft') && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReviewAction('promote_to_entity')}
                        aria-label={`Promote ${activeIdea.title} to catalog entity`}
                        title="Create linked catalog entity from this idea"
                        className="inline-flex items-center gap-1.5 rounded-md border border-blue-600/40 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Promote to Entity</span>
                      </button>
                    )}
                    {(activeIdea.status === 'rejected' || activeIdea.status === 'deferred' || activeIdea.status === 'archived') && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReviewAction('reopen')}
                        aria-label={`Reopen ${activeIdea.title}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reopen</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditMode(activeIdea)}
                      aria-label={`Edit ${activeIdea.title}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    {activeReviews.some((r) => r.snapshotBefore) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReviewAction('undo_last_review')}
                        aria-label={`Undo last review on ${activeIdea.title}`}
                        title="Undo most recent review decision"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Undo</span>
                      </button>
                    )}
                    {activeIdea.status !== 'archived' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReviewAction('archive')}
                        aria-label={`Archive ${activeIdea.title}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Archive</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Specification Body */}
              {!isEditing && (
                <div className="space-y-4 text-sm">
                  {activeIdea.description && (
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Design Detail
                      </h3>
                      <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                        {activeIdea.description}
                      </p>
                    </div>
                  )}

                  {activeIdea.gameplayPurpose && (
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Gameplay Purpose
                      </h3>
                      <p className="mt-1 text-slate-700 dark:text-slate-300">
                        {activeIdea.gameplayPurpose}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {activeIdea.advantages.length > 0 && (
                      <div>
                        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Advantages
                        </h3>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                          {activeIdea.advantages.map((a, idx) => (
                            <li key={idx}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {activeIdea.disadvantages.length > 0 && (
                      <div>
                        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Trade-offs & Risks
                        </h3>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                          {activeIdea.disadvantages.map((d, idx) => (
                            <li key={idx}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {activeIdea.visualBrief && (
                    <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Visual Concept Brief
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {activeIdea.visualBrief}
                      </p>
                    </div>
                  )}

                  {activeIdea.rejectionReason && (
                    <div className="rounded-md border border-red-200 bg-red-50/70 p-3 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                      <strong>Rejection Rationale:</strong> {activeIdea.rejectionReason}
                    </div>
                  )}

                  {/* Separately Reviewable Sub-Proposals */}
                  {activeIdea.subProposals.length > 0 && (
                    <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                      <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Sub-Proposals (Partial Acceptance)
                      </h3>
                      <ul className="mt-2 divide-y divide-slate-200 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                        {activeIdea.subProposals.map((sp) => (
                          <li key={sp.id} className="flex flex-col justify-between gap-2 p-3 sm:flex-row sm:items-center">
                            <div>
                              <div className="flex items-center gap-2 text-xs font-medium text-slate-900 dark:text-slate-100">
                                <span>{sp.title}</span>
                                <StatusText status={sp.status} />
                              </div>
                              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{sp.detail}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleReviewAction('toggle_subproposal', {
                                    subProposalId: sp.id,
                                    subProposalStatus: 'accepted',
                                  })
                                }
                                aria-label={`Accept sub-proposal ${sp.title}`}
                                className="rounded border border-emerald-600/30 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleReviewAction('toggle_subproposal', {
                                    subProposalId: sp.id,
                                    subProposalStatus: 'rejected',
                                  })
                                }
                                aria-label={`Reject sub-proposal ${sp.title}`}
                                className="rounded border border-red-600/30 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                              >
                                Reject
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Metadata Summary */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <span>Complexity: <strong className="text-slate-800 dark:text-slate-200">{activeIdea.complexity}</strong></span>
                    <span>Playability Impact: <strong className="text-slate-800 dark:text-slate-200">{activeIdea.playabilityImpact}</strong></span>
                    {activeIdea.linkedEntityIds.length > 0 && (
                      <span className="font-mono">Links: {activeIdea.linkedEntityIds.join(', ')}</span>
                    )}
                    {activeIdea.promotedEntityId && (
                      <span className="font-mono text-blue-700 dark:text-blue-400">
                        Promoted Entity: {activeIdea.promotedEntityId}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Comments & Feedback Input */}
              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Review Feedback & Comments ({activeComments.length})
                </h3>
                <form onSubmit={handlePostComment} className="mt-2 flex flex-col gap-2">
                  <label htmlFor="idea-review-comment" className="sr-only">
                    Comment or change request note
                  </label>
                  <textarea
                    id="idea-review-comment"
                    rows={2}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Write feedback for Request Changes / Reject, or post a standalone comment..."
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <div className="flex items-center justify-end">
                    <button
                      type="submit"
                      disabled={busy || !reviewComment.trim()}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Post Comment
                    </button>
                  </div>
                </form>

                {activeComments.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {activeComments.map((c) => (
                      <li
                        key={c.id}
                        className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {c.author} · {c.actionType}
                          </span>
                          <span className="font-mono">{c.createdAt.slice(0, 16).replace('T', ' ')}</span>
                        </div>
                        <p className="mt-1 text-slate-700 dark:text-slate-300">{c.body}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Review Audit History */}
              {activeReviews.length > 0 && (
                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Revision & Review History ({activeReviews.length})
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    {activeReviews.map((rev) => (
                      <li key={rev.id} className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          <span className="font-mono text-slate-800 dark:text-slate-200">
                            rev {rev.previousRevision}→{rev.nextRevision}
                          </span>{' '}
                          · {rev.decision} ({rev.previousStatus} → {rev.nextStatus}) by {rev.actor}
                        </span>
                        <span className="font-mono text-[11px]">{rev.createdAt.slice(0, 10)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Create Idea Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="new-idea-title">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 id="new-idea-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add New Game Idea
              </h2>
              <button type="button" onClick={() => setShowNewModal(false)} aria-label="Close new idea dialog" className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleCreateIdea} className="mt-4 space-y-3.5">
              {formError && (
                <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {formError}
                </p>
              )}
              <div>
                <label htmlFor="new-idea-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Idea Title *
                </label>
                <input
                  id="new-idea-name"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Thermal Vent Barricade"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="new-idea-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Category
                </label>
                <select
                  id="new-idea-category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as EntityCategory | 'general')}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="general">General / Core Mechanics</option>
                  {ENTITY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="new-idea-summary" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Short Summary *
                </label>
                <textarea
                  id="new-idea-summary"
                  rows={2}
                  required
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="One-sentence summary of the mechanic or content idea..."
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="new-idea-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Detailed Description
                </label>
                <textarea
                  id="new-idea-desc"
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="new-idea-purpose" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Gameplay Purpose
                </label>
                <input
                  id="new-idea-purpose"
                  type="text"
                  value={newPurpose}
                  onChange={(e) => setNewPurpose(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="new-idea-brief" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Visual Brief (Optional)
                </label>
                <input
                  id="new-idea-brief"
                  type="text"
                  value={newVisualBrief}
                  onChange={(e) => setNewVisualBrief(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={newNeedsVisual}
                  onChange={(e) => setNewNeedsVisual(e.target.checked)}
                />
                <span>Flag for visual concept exploration</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Save Idea to Disk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="import-batch-title">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 id="import-batch-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Import Assistant Suggestions Batch (JSON)
              </h2>
              <button type="button" onClick={() => setShowImportModal(false)} aria-label="Close batch import dialog" className="p-1 text-slate-500">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Imported items enter <code className="font-mono">under_review</code> status and never overwrite existing user inputs.
            </p>
            <form onSubmit={handleBatchImport} className="mt-3 space-y-3">
              {importError && (
                <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {importError}
                </p>
              )}
              <textarea
                aria-label="Assistant suggestions JSON payload"
                rows={12}
                value={batchJson}
                onChange={(e) => setBatchJson(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Import Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConflictDialog
        conflict={conflict}
        onClose={() => setConflict(null)}
        onReload={async () => {
          setConflict(null);
          setIsEditing(false);
          await refresh();
        }}
        onForceSave={isEditing && conflict ? () => handleSaveEdit(conflict.actualRevision) : undefined}
      />
    </StudioShell>
  );
}
