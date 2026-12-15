'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  Link2,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  EntityCategory,
  EntityRecord,
  RecordStatus,
  RelationType,
  WorkspaceSnapshot,
} from '@/lib/types';
import { ENTITY_CATEGORIES, RELATION_TYPES } from '@/lib/types';
import { useWorkspace } from '@/lib/useWorkspace';
import { StudioShell } from '@/components/StudioShell';
import { StatusText } from '@/components/ui/StatusText';
import { StudioImage } from '@/components/ui/StudioImage';
import { ConflictDialog, type ConflictState } from '@/components/ui/ConflictDialog';

export function CatalogView({ initialSnapshot }: { initialSnapshot: WorkspaceSnapshot }) {
  const { workspace, refresh, isRefreshing } = useWorkspace(initialSnapshot);
  const searchParams = useSearchParams();
  const initialCat = (searchParams.get('category') as EntityCategory | 'all') || 'all';
  const initialSelect = searchParams.get('select') || null;

  const [category, setCategory] = useState<EntityCategory | 'all'>(initialCat);
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelect || workspace.entities[0]?.id || null,
  );

  // Create entity modal
  const [showCreate, setShowCreate] = useState(false);
  const [newType, setNewType] = useState<EntityCategory>('tower');
  const [newName, setNewName] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCost, setNewCost] = useState('85');
  const [newRange, setNewRange] = useState('3.2');
  const [newHealth, setNewHealth] = useState('120');
  const [newCampaignOrder, setNewCampaignOrder] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Selected entity edit buffer
  const activeEntity: EntityRecord | null = useMemo(() => {
    const found = workspace.entities.find((e) => e.id === selectedId);
    if (found) return found;
    return workspace.entities.find((e) => e.status !== 'archived') || null;
  }, [workspace.entities, selectedId]);

  const [draftForId, setDraftForId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState<RecordStatus>('draft');
  const [editVisualBrief, setEditVisualBrief] = useState('');
  const [editNeedsArt, setEditNeedsArt] = useState(false);
  const [editOrder, setEditOrder] = useState('');
  const [editMandatory, setEditMandatory] = useState(true);
  const [editAttrJson, setEditAttrJson] = useState('{}');

  function loadEditor(ent: EntityRecord) {
    setDraftForId(ent.id);
    setEditName(ent.name);
    setEditSummary(ent.summary);
    setEditDesc(ent.description);
    setEditStatus(ent.status);
    setEditVisualBrief(ent.visualBrief);
    setEditNeedsArt(ent.needsConceptArt);
    setEditOrder(ent.campaignOrder !== undefined ? String(ent.campaignOrder) : '');
    setEditMandatory(ent.mandatory ?? true);
    setEditAttrJson(JSON.stringify(ent.attributes, null, 2));
  }

  // Keep editor synced when selection changes
  if (activeEntity && draftForId !== activeEntity.id) {
    loadEditor(activeEntity);
  }

  // Relation picker state
  const [relType, setRelType] = useState<RelationType>('references');
  const [relTargetId, setRelTargetId] = useState('');
  const [relNote, setRelNote] = useState('');

  // Comment state
  const [commentBody, setCommentBody] = useState('');

  // Dependency warning dialog (STU-06)
  const [depWarning, setDepWarning] = useState<{
    mode: 'archive' | 'hard_delete';
    message: string;
    referencingIds: string[];
  } | null>(null);

  const [conflict, setConflict] = useState<ConflictState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const filteredEntities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.entities.filter((e) => {
      if (!showArchived && e.status === 'archived') return false;
      if (category !== 'all' && e.entityType !== category) return false;
      if (q) {
        const hay = `${e.id} ${e.name} ${e.summary} ${e.entityType} ${e.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [workspace.entities, category, search, showArchived]);

  const entityLookup = useMemo(() => {
    const m = new Map<string, EntityRecord>();
    for (const e of workspace.entities) m.set(e.id, e);
    return m;
  }, [workspace.entities]);

  const outboundRels = activeEntity ? workspace.relationIndex.outbound[activeEntity.id] || [] : [];
  const inboundRels = activeEntity ? workspace.relationIndex.inbound[activeEntity.id] || [] : [];
  const entityComments = activeEntity
    ? workspace.comments.filter((c) => c.targetId === activeEntity.id)
    : [];
  const selectedVariant = activeEntity?.selectedVariantId
    ? workspace.artVariants.find((v) => v.id === activeEntity.selectedVariantId)
    : workspace.artVariants.find((v) => v.entityId === activeEntity?.id && v.isSelected);

  async function handleCreateEntity(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    if (!newName.trim() || !newSummary.trim()) {
      setCreateError('Name and summary are required.');
      return;
    }
    const attributes: Record<string, string | number | boolean> = {};
    if (newType === 'tower') {
      attributes.cost = Number(newCost) || 80;
      attributes.range = Number(newRange) || 3;
    } else if (newType === 'enemy') {
      attributes.health = Number(newHealth) || 100;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType: newType,
          name: newName.trim(),
          summary: newSummary.trim(),
          description: newDesc.trim(),
          attributes,
          campaignOrder: newCampaignOrder ? Number(newCampaignOrder) : undefined,
          status: 'draft',
          needsConceptArt: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || 'Failed to create entity.');
        return;
      }
      setShowCreate(false);
      setNewName('');
      setNewSummary('');
      setNewDesc('');
      setSelectedId(data.entity.id);
      setDraftForId(null);
      setNotice(`Created ${data.entity.id} (${data.entity.name}) under docs/temp/data/entities/${data.entity.entityType}/.`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEntity(forceRevision?: number) {
    if (!activeEntity) return;
    setError(null);
    setNotice(null);

    let parsedAttrs: Record<string, string | number | boolean>;
    try {
      parsedAttrs = JSON.parse(editAttrJson);
    } catch {
      setError('Attributes must be valid JSON key-value pairs.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/entities/${encodeURIComponent(activeEntity.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedRevision: forceRevision ?? activeEntity.revision,
          name: editName.trim(),
          summary: editSummary.trim(),
          description: editDesc.trim(),
          status: editStatus,
          visualBrief: editVisualBrief.trim(),
          needsConceptArt: editNeedsArt,
          campaignOrder: editOrder.trim() ? Number(editOrder) : undefined,
          mandatory: editMandatory,
          attributes: parsedAttrs,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.code === 'REVISION_CONFLICT') {
        setConflict({
          recordId: activeEntity.id,
          expectedRevision: data.expectedRevision,
          actualRevision: data.actualRevision,
          message: data.error,
          currentRecord: data.currentRecord,
        });
        return;
      }
      if (!res.ok) {
        setError(data.error || 'Failed to save entity.');
        return;
      }
      setConflict(null);
      setDraftForId(null);
      setNotice(`Saved ${activeEntity.id} (rev ${data.entity.revision}).`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleAddRelation(e: React.FormEvent) {
    e.preventDefault();
    if (!activeEntity || !relTargetId) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/relations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromId: activeEntity.id,
          toId: relTargetId,
          relationType: relType,
          note: relNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create link.');
        return;
      }
      setRelTargetId('');
      setRelNote('');
      setNotice(`Linked ${activeEntity.id} —${relType}→ ${data.relation.toId}.`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteRelation(relId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/relations?id=${encodeURIComponent(relId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setNotice(`Removed relation ${relId}.`);
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleArchiveOrDelete(mode: 'archive' | 'hard_delete', forceResolveDeps = false) {
    if (!activeEntity) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/entities/${encodeURIComponent(activeEntity.id)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedRevision: activeEntity.revision,
          mode,
          forceResolveDeps,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.code === 'REFERENCED_RECORD') {
        setDepWarning({
          mode,
          message: data.error,
          referencingIds: data.referencingIds || [],
        });
        return;
      }
      if (!res.ok) {
        setError(data.error || 'Operation failed.');
        return;
      }
      setDepWarning(null);
      setNotice(
        mode === 'hard_delete'
          ? `Permanently deleted ${activeEntity.id} and removed ${data.resolvedRelationIds.length} link(s).`
          : `Archived ${activeEntity.id} and archived ${data.resolvedRelationIds.length} link(s).`,
      );
      setDraftForId(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeEntity || !commentBody.trim()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetId: activeEntity.id,
          targetKind: 'entity',
          body: commentBody.trim(),
        }),
      });
      if (res.ok) {
        setCommentBody('');
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <StudioShell
      sectionTitle="Game Design Catalog"
      onRefresh={refresh}
      isRefreshing={isRefreshing}
      errorCount={workspace.validation.errorCount}
      primaryAction={
        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Entity</span>
        </button>
      }
    >
      {/* Category Selector & Search */}
      <div className="space-y-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search catalog by ID, name, tag..."
              aria-label="Search catalog entities"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            <span>Show archived records</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Entity categories">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            onClick={() => setCategory('all')}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              category === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            All <span className="ml-1 font-mono opacity-75">{workspace.entities.filter((e) => showArchived || e.status !== 'archived').length}</span>
          </button>
          {ENTITY_CATEGORIES.map((cat) => {
            const count = workspace.entities.filter(
              (e) => e.entityType === cat.id && (showArchived || e.status !== 'archived'),
            ).length;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {cat.shortLabel} <span className="ml-1 font-mono opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div role="status" className="mt-4 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline">Dismiss</button>
        </div>
      )}
      {error && (
        <div role="alert" className="mt-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="underline">Dismiss</button>
        </div>
      )}

      {/* Split Workspace */}
      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Catalog Table / List */}
        <section
          aria-label="Entity catalog list"
          className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-5"
        >
          {filteredEntities.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No entities match the selected category and filter.
            </div>
          ) : (
            <ul className="max-h-[760px] divide-y divide-slate-200 overflow-y-auto dark:divide-slate-800">
              {filteredEntities.map((ent) => {
                const outLen = (workspace.relationIndex.outbound[ent.id] || []).length;
                const inLen = (workspace.relationIndex.inbound[ent.id] || []).length;
                const isSel = activeEntity?.id === ent.id;
                return (
                  <li key={ent.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(ent.id);
                        loadEditor(ent);
                        setError(null);
                      }}
                      className={`block w-full px-4 py-3 text-left transition-colors ${
                        isSel
                          ? 'bg-blue-50/70 dark:bg-blue-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          {ent.id} · {ent.entityType} · rev {ent.revision}
                        </span>
                        <StatusText status={ent.status} />
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {ent.name}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                        {ent.summary}
                      </p>
                      <div className="mt-1.5 flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        <span>{outLen} out</span>
                        <span>{inLen} in</span>
                        {ent.campaignOrder !== undefined && <span>step {ent.campaignOrder}</span>}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Reusable Record Editor & Bidirectional Links */}
        <section
          aria-label="Entity editor"
          className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] lg:col-span-7"
        >
          {!activeEntity ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Select a catalog entity to inspect and edit.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Top identity bar + selected art */}
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{activeEntity.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeEntity.entityType}</span>
                    <span aria-hidden="true">·</span>
                    <span>rev {activeEntity.revision}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeEntity.author}</span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                    {activeEntity.name}
                  </h2>
                </div>
                {selectedVariant && (
                  <Link
                    href={`/visuals?entity=${encodeURIComponent(activeEntity.id)}`}
                    className="h-20 w-28 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100 dark:border-slate-700"
                    title="Inspect concept art variants"
                  >
                    <StudioImage
                      entityId={selectedVariant.entityId}
                      filename={selectedVariant.filename}
                      alt={`${activeEntity.name} selected concept art`}
                    />
                  </Link>
                )}
              </div>

              {/* Core Fields Form */}
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="ent-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Display Name
                    </label>
                    <input
                      id="ent-name"
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="ent-status" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Review Status
                    </label>
                    <select
                      id="ent-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as RecordStatus)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="draft">Draft</option>
                      <option value="under_review">Under Review</option>
                      <option value="accepted">Accepted</option>
                      <option value="promoted">Promoted</option>
                      <option value="revision_requested">Changes Requested</option>
                      <option value="deferred">Deferred</option>
                      <option value="rejected">Rejected</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="ent-summary" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Summary
                  </label>
                  <textarea
                    id="ent-summary"
                    rows={2}
                    value={editSummary}
                    onChange={(e) => setEditSummary(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="ent-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Detailed Design Notes
                  </label>
                  <textarea
                    id="ent-desc"
                    rows={3}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ent-order" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Campaign Step Order (Optional)
                    </label>
                    <input
                      id="ent-order"
                      type="number"
                      value={editOrder}
                      onChange={(e) => setEditOrder(e.target.value)}
                      placeholder="e.g. 1, 2, 3"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex flex-col justify-end gap-2 pb-1">
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={editMandatory}
                        onChange={(e) => setEditMandatory(e.target.checked)}
                      />
                      <span>Mandatory campaign progression</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={editNeedsArt}
                        onChange={(e) => setEditNeedsArt(e.target.checked)}
                      />
                      <span>Needs concept art exploration</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label htmlFor="ent-brief" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Visual Prompt Brief
                  </label>
                  <textarea
                    id="ent-brief"
                    rows={2}
                    value={editVisualBrief}
                    onChange={(e) => setEditVisualBrief(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="ent-attrs" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Structured Attributes (JSON)
                  </label>
                  <textarea
                    id="ent-attrs"
                    rows={4}
                    value={editAttrJson}
                    onChange={(e) => setEditAttrJson(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSaveEntity()}
                      className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Changes</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleArchiveOrDelete('archive', false)}
                      aria-label={`Archive ${activeEntity.name}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Archive</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleArchiveOrDelete('hard_delete', false)}
                      aria-label={`Delete ${activeEntity.name}`}
                      className="inline-flex items-center gap-1 rounded-md border border-red-600/30 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hard Delete</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Bidirectional Relationships */}
              <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Link2 className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>Bidirectional Relationships</span>
                  </h3>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Authority: canonical relations/
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Outbound */}
                  <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Outbound ({outboundRels.length})</span>
                    </div>
                    {outboundRels.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-500">No outbound links.</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-xs">
                        {outboundRels.map((r) => {
                          const target = entityLookup.get(r.toId);
                          return (
                            <li key={r.id} className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => target && setSelectedId(target.id)}
                                className="truncate text-left hover:text-blue-600 dark:hover:text-blue-400"
                              >
                                <span className="font-mono text-[11px] text-slate-500">{r.relationType}</span>{' '}
                                <span className="font-medium text-slate-900 dark:text-slate-100">
                                  {target ? target.name : r.toId}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRelation(r.id)}
                                aria-label={`Remove link ${r.id}`}
                                className="text-slate-400 hover:text-red-600"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Inbound */}
                  <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inbound ({inboundRels.length})</span>
                    </div>
                    {inboundRels.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-500">No inbound references.</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-xs">
                        {inboundRels.map((r) => {
                          const src = entityLookup.get(r.fromId);
                          const meta = RELATION_TYPES.find((rt) => rt.id === r.relationType);
                          return (
                            <li key={r.id} className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => src && setSelectedId(src.id)}
                                className="truncate text-left hover:text-blue-600 dark:hover:text-blue-400"
                              >
                                <span className="font-mono text-[11px] text-slate-500">
                                  {meta?.reverseLabel || r.relationType}
                                </span>{' '}
                                <span className="font-medium text-slate-900 dark:text-slate-100">
                                  {src ? src.name : r.fromId}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRelation(r.id)}
                                aria-label={`Remove inbound link ${r.id}`}
                                className="text-slate-400 hover:text-red-600"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Add Outbound Relation Form */}
                <form onSubmit={handleAddRelation} className="mt-3 flex flex-wrap items-end gap-2">
                  <div>
                    <label htmlFor="rel-type" className="block text-[11px] font-medium text-slate-500">
                      Relation
                    </label>
                    <select
                      id="rel-type"
                      value={relType}
                      onChange={(e) => setRelType(e.target.value as RelationType)}
                      className="mt-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      {RELATION_TYPES.map((rt) => (
                        <option key={rt.id} value={rt.id}>
                          {rt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="min-w-[180px] flex-1">
                    <label htmlFor="rel-target" className="block text-[11px] font-medium text-slate-500">
                      Target Entity
                    </label>
                    <select
                      id="rel-target"
                      value={relTargetId}
                      onChange={(e) => setRelTargetId(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="">Choose target...</option>
                      {workspace.entities
                        .filter((e) => e.id !== activeEntity.id && e.status !== 'archived')
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.id} — {e.name} ({e.entityType})
                          </option>
                        ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !relTargetId}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    Add Link
                  </button>
                </form>
              </div>

              {/* Comments */}
              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Entity Notes & Discussion ({entityComments.length})
                </h3>
                <form onSubmit={handlePostComment} className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder="Add design or balancing comment..."
                    aria-label="Add entity comment"
                    className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={busy || !commentBody.trim()}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    Comment
                  </button>
                </form>
                {entityComments.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {entityComments.map((c) => (
                      <li key={c.id} className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{c.author}:</span>{' '}
                        <span className="text-slate-600 dark:text-slate-400">{c.body}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Create Entity Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="create-ent-title">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 id="create-ent-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Create Catalog Entity
              </h2>
              <button type="button" onClick={() => setShowCreate(false)} aria-label="Close create entity dialog">
                <X className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleCreateEntity} className="mt-4 space-y-3.5">
              {createError && <p role="alert" className="text-xs font-medium text-red-600">{createError}</p>}
              <div>
                <label htmlFor="new-ent-type" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Category</label>
                <select
                  id="new-ent-type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as EntityCategory)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {ENTITY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="new-ent-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Name *</label>
                <input
                  id="new-ent-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Haunted Radio Tower"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="new-ent-summary" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Summary *</label>
                <textarea
                  id="new-ent-summary"
                  rows={2}
                  required
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              {newType === 'tower' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="new-twr-cost" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Build Cost</label>
                    <input id="new-twr-cost" type="number" value={newCost} onChange={(e) => setNewCost(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950" />
                  </div>
                  <div>
                    <label htmlFor="new-twr-range" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Range</label>
                    <input id="new-twr-range" type="number" step="0.1" value={newRange} onChange={(e) => setNewRange(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950" />
                  </div>
                </div>
              )}
              {newType === 'enemy' && (
                <div>
                  <label htmlFor="new-enm-hp" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Health</label>
                  <input id="new-enm-hp" type="number" value={newHealth} onChange={(e) => setNewHealth(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
              )}
              {(newType === 'camp' || newType === 'level' || newType === 'mission') && (
                <div>
                  <label htmlFor="new-camp-order" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Campaign Step Order</label>
                  <input id="new-camp-order" type="number" value={newCampaignOrder} onChange={(e) => setNewCampaignOrder(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
              )}
              <div>
                <label htmlFor="new-ent-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Design Notes</label>
                <textarea id="new-ent-desc" rows={2} value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300">Cancel</button>
                <button type="submit" disabled={busy} className="rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700">Create Entity</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dependency Resolution Confirmation Modal (STU-06) */}
      {depWarning && activeEntity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="dep-warn-title">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <h2 id="dep-warn-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Referenced Record Dependency Check
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {depWarning.message}
                </p>
              </div>
            </div>
            <ul className="mt-4 max-h-40 space-y-1 overflow-auto rounded border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              {depWarning.referencingIds.map((refStr, idx) => (
                <li key={idx}>{refStr}</li>
              ))}
            </ul>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDepWarning(null)}
                className="rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleArchiveOrDelete(depWarning.mode, true)}
                className="rounded-md bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700"
              >
                {depWarning.mode === 'hard_delete'
                  ? 'Confirm Hard Delete & Remove Links'
                  : 'Archive Record & Archive Links'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConflictDialog
        conflict={conflict}
        onClose={() => setConflict(null)}
        onReload={async () => {
          setConflict(null);
          setDraftForId(null);
          await refresh();
        }}
        onForceSave={conflict ? () => handleSaveEntity(conflict.actualRevision) : undefined}
      />
    </StudioShell>
  );
}
