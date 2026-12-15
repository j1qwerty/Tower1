'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  Copy,
  FileJson,
  Layers,
  Maximize2,
  Palette,
  RefreshCw,
  Star,
  Upload,
  X,
} from 'lucide-react';
import type { ArtVariantRecord, WorkspaceSnapshot } from '@/lib/types';
import { useWorkspace } from '@/lib/useWorkspace';
import { StudioShell } from '@/components/StudioShell';
import { StatusText } from '@/components/ui/StatusText';
import { StudioImage } from '@/components/ui/StudioImage';

export function VisualsView({ initialSnapshot }: { initialSnapshot: WorkspaceSnapshot }) {
  const { workspace, refresh, isRefreshing } = useWorkspace(initialSnapshot);
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'styles' ? 'styles' : 'concepts';
  const initialEntity = searchParams.get('entity') || 'TWR-SHOWER';

  const [tab, setTab] = useState<'concepts' | 'styles'>(initialTab);
  const [selectedEntityId, setSelectedEntityId] = useState<string>(initialEntity);
  const [batchSelection, setBatchSelection] = useState<string[]>(['TWR-SHOWER', 'TWR-CLIPPER']);

  // Job export modal/panel
  const [jobTitle, setJobTitle] = useState('');
  const [jobPrompt, setJobPrompt] = useState('');
  const [jobConstraints] = useState(
    'Provisional 2 GB VRAM target: clean silhouette, shared trim textures, neutral backdrop or readable isometric camera.',
  );
  const [jobComments, setJobComments] = useState('');
  const [jobStyleId, setJobStyleId] = useState(workspace.manifest.approvedArtStyleId || 'STYLE-HANDPAINTED');
  const [jobVariantsCount, setJobVariantsCount] = useState(2);
  const [exportedPayload, setExportedPayload] = useState<Record<string, unknown> | null>(null);

  // Import variant form
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPrompt, setUploadPrompt] = useState('');
  const [uploadProvenance, setUploadProvenance] = useState('External generation batch');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Variant regeneration modal
  const [regenVariant, setRegenVariant] = useState<ArtVariantRecord | null>(null);
  const [regenComment, setRegenComment] = useState('');

  // Lightbox preview
  const [lightbox, setLightbox] = useState<ArtVariantRecord | null>(null);

  // Combine art styles state
  const [combineIds, setCombineIds] = useState<string[]>(['STYLE-HANDPAINTED', 'STYLE-DIORAMA']);
  const [combineName, setCombineName] = useState('');
  const [combineSummary, setCombineSummary] = useState('');

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const visualEntities = useMemo(
    () =>
      workspace.entities.filter(
        (e) =>
          e.status !== 'archived' &&
          (e.needsConceptArt || workspace.artVariants.some((v) => v.entityId === e.id)),
      ),
    [workspace.entities, workspace.artVariants],
  );

  const activeEntity =
    visualEntities.find((e) => e.id === selectedEntityId) || visualEntities[0] || null;

  const entityVariants = useMemo(
    () =>
      activeEntity
        ? workspace.artVariants.filter((v) => v.entityId === activeEntity.id)
        : [],
    [workspace.artVariants, activeEntity],
  );

  function toggleBatchId(id: string) {
    setBatchSelection((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleExportArtJob(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const targets = batchSelection.length > 0 ? batchSelection : activeEntity ? [activeEntity.id] : [];
    if (targets.length === 0) {
      setError('Select at least one entity for the generation job.');
      return;
    }
    const promptToSend =
      jobPrompt.trim() ||
      activeEntity?.visualBrief ||
      `Concept art variants for ${targets.join(', ')}`;

    setBusy(true);
    try {
      const res = await fetch('/api/art/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: jobTitle.trim() || `Visual Batch (${targets.join(', ')})`,
          entityIds: targets,
          artStyleId: jobStyleId || undefined,
          prompt: promptToSend,
          constraints: jobConstraints,
          requestedVariants: jobVariantsCount,
          comments: jobComments,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create art job.');
        return;
      }
      setExportedPayload(data.exportPayload);
      setNotice(`Exported job ${data.job.id} to docs/temp/exports/art-job-${data.job.id}.json.`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadVariant(e: React.FormEvent) {
    e.preventDefault();
    setUploadError(null);
    if (!activeEntity || !uploadFile) {
      setUploadError('Choose a PNG, JPG, or WebP image file (max 5 MB).');
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('entityId', activeEntity.id);
      fd.append('artStyleId', jobStyleId);
      fd.append('prompt', uploadPrompt.trim() || activeEntity.visualBrief || activeEntity.summary);
      fd.append('provenance', uploadProvenance.trim() || 'Manual concept import');
      fd.append('notes', uploadNotes.trim());

      const res = await fetch('/api/art/variants', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || 'Upload rejected.');
        return;
      }
      setShowUpload(false);
      setUploadFile(null);
      setUploadPrompt('');
      setUploadNotes('');
      setNotice(`Imported variant ${data.variant.id} into docs/temp/images/${activeEntity.id}/${data.variant.filename}.`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleVariantDecision(
    variant: ArtVariantRecord,
    decision: 'approve' | 'reject' | 'select' | 'regenerate',
    comment = '',
  ) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/art/variants/${encodeURIComponent(variant.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedRevision: variant.revision,
          decision,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Variant review failed.');
        return;
      }
      setRegenVariant(null);
      setRegenComment('');
      if (data.regenerationJob) {
        setNotice(
          `Marked ${variant.id} for regeneration and queued linked job ${data.regenerationJob.id}. Prior variant preserved.`,
        );
      } else {
        setNotice(`Updated variant ${variant.id} (${decision}).`);
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleStyleState(id: string, revision: number, styleState: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/art/styles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, expectedRevision: revision, styleState }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to update art style.');
        return;
      }
      setNotice(`Art style ${id} marked as ${styleState}.`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCombineStyles(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (combineIds.length < 2 || !combineName.trim()) {
      setError('Select at least 2 styles and enter a name for the combined direction.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/art/styles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'combine',
          sourceIds: combineIds,
          name: combineName.trim(),
          summary: combineSummary.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not combine styles.');
        return;
      }
      setCombineName('');
      setCombineSummary('');
      setNotice(`Created combined candidate style ${data.style.id} (${data.style.name}).`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <StudioShell
      sectionTitle="Visual Exploration Board"
      onRefresh={refresh}
      isRefreshing={isRefreshing}
      errorCount={workspace.validation.errorCount}
      primaryAction={
        <button
          type="button"
          onClick={() => {
            setUploadError(null);
            setShowUpload(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Import Variant Image</span>
        </button>
      }
    >
      {/* Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900" role="tablist" aria-label="Visual studio sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'concepts'}
            onClick={() => setTab('concepts')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              tab === 'concepts'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Entity Concepts & Jobs ({workspace.artVariants.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'styles'}
            onClick={() => setTab('styles')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              tab === 'styles'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Art Style Explorer ({workspace.artStyles.length})</span>
          </button>
        </div>

        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {workspace.manifest.approvedArtStyleId
            ? `Master Style: ${workspace.manifest.approvedArtStyleId}`
            : 'Pre-style-gate exploration (manual job export/import)'}
        </span>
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

      {/* TAB 1: ENTITY CONCEPTS, BATCH JOBS & SIDE-BY-SIDE VARIANT REVIEW */}
      {tab === 'concepts' && (
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Queue + Batch Selection */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Visual Exploration Queue
                </h2>
                <span className="font-mono text-[11px] text-slate-500">
                  {batchSelection.length} selected for batch
                </span>
              </div>
              <ul className="max-h-[420px] divide-y divide-slate-200 overflow-y-auto dark:divide-slate-800">
                {visualEntities.map((ent) => {
                  const vCount = workspace.artVariants.filter((v) => v.entityId === ent.id).length;
                  const isSel = activeEntity?.id === ent.id;
                  const inBatch = batchSelection.includes(ent.id);
                  return (
                    <li
                      key={ent.id}
                      className={`flex items-start gap-2.5 px-4 py-3 ${
                        isSel ? 'bg-blue-50/70 dark:bg-blue-950/40' : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={inBatch}
                        onChange={() => toggleBatchId(ent.id)}
                        aria-label={`Include ${ent.name} in batch export`}
                        className="mt-1"
                      />
                      <button
                        type="button"
                        onClick={() => setSelectedEntityId(ent.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-slate-500">
                          <span>{ent.id}</span>
                          <span>{vCount} variant{vCount === 1 ? '' : 's'}</span>
                        </div>
                        <div className="mt-0.5 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {ent.name}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                          {ent.visualBrief || ent.summary}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Batch Job Exporter */}
            <form
              onSubmit={handleExportArtJob}
              className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#111827]"
            >
              <h2 className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <FileJson className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span>Batch Export Art Generation Job</span>
              </h2>
              <div>
                <label htmlFor="job-title" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Job Title
                </label>
                <input
                  id="job-title"
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Tower Silhouette Pass 2"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div className="space-y-2.5">
                <div>
                  <label htmlFor="job-style" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Reference Style
                  </label>
                  <select
                    id="job-style"
                    value={jobStyleId}
                    onChange={(e) => setJobStyleId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">None (Subject Only)</option>
                    {workspace.artStyles.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="job-count" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Variants Requested
                  </label>
                  <input
                    id="job-count"
                    type="number"
                    min={1}
                    max={8}
                    value={jobVariantsCount}
                    onChange={(e) => setJobVariantsCount(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="job-prompt" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Shared Prompt Instructions
                </label>
                <textarea
                  id="job-prompt"
                  rows={2}
                  value={jobPrompt}
                  onChange={(e) => setJobPrompt(e.target.value)}
                  placeholder="Optional override; entity visual briefs are automatically bundled..."
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label htmlFor="job-comments" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Reviewer Constraints / Notes
                </label>
                <input
                  id="job-comments"
                  type="text"
                  value={jobComments}
                  onChange={(e) => setJobComments(e.target.value)}
                  placeholder="Keep nozzle glow clear at isometric zoom..."
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-md bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
              >
                Export Job Payload ({batchSelection.length || 1} Target{batchSelection.length === 1 ? '' : 's'})
              </button>
            </form>
          </aside>

          {/* Right Side-by-Side Variant Comparison & Job History */}
          <div className="space-y-6 lg:col-span-8">
            {activeEntity && (
              <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <div className="font-mono text-xs text-slate-500">
                      {activeEntity.id} · {activeEntity.entityType} · rev {activeEntity.revision}
                    </div>
                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      {activeEntity.name} — Variant Comparison
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {activeEntity.visualBrief || activeEntity.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadError(null);
                      setShowUpload(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Variant</span>
                  </button>
                </div>

                {entityVariants.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No imported variants for {activeEntity.name} yet. Export an art job and import generated images here.
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {entityVariants.map((variant) => {
                      const styleObj = workspace.artStyles.find((s) => s.id === variant.artStyleId);
                      return (
                        <article
                          key={variant.id}
                          className={`overflow-hidden rounded-lg border bg-slate-50/50 dark:bg-slate-900/50 ${
                            variant.isSelected
                              ? 'border-blue-600 dark:border-blue-500'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                            <StudioImage
                              entityId={variant.entityId}
                              filename={variant.filename}
                              alt={`${activeEntity.name} variant ${variant.id}`}
                            />
                            <button
                              type="button"
                              onClick={() => setLightbox(variant)}
                              aria-label={`Preview ${variant.id} full size`}
                              className="absolute right-2.5 top-2.5 rounded-md bg-slate-950/75 p-1.5 text-white hover:bg-slate-950"
                            >
                              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="p-4 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                                {variant.id} {variant.isSelected ? '· Active Concept' : ''}
                              </span>
                              <StatusText status={variant.reviewStatus} />
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              <span>{variant.provenance}</span>
                              {styleObj && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span>{styleObj.name}</span>
                                </>
                              )}
                            </div>
                            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                              {variant.prompt}
                            </p>
                            {variant.notes && (
                              <p className="text-xs italic text-slate-600 dark:text-slate-400">
                                Note: {variant.notes}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <button
                                type="button"
                                disabled={busy || variant.isSelected}
                                onClick={() => handleVariantDecision(variant, 'select')}
                                aria-label={`Select ${variant.id} as active art`}
                                className="inline-flex items-center gap-1 rounded border border-blue-600/40 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                              >
                                <Star className="h-3 w-3" aria-hidden="true" />
                                <span>{variant.isSelected ? 'Selected' : 'Set Active'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleVariantDecision(variant, 'approve')}
                                aria-label={`Approve variant ${variant.id}`}
                                className="inline-flex items-center gap-1 rounded border border-emerald-600/30 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                              >
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleVariantDecision(variant, 'reject')}
                                aria-label={`Reject variant ${variant.id}`}
                                className="inline-flex items-center gap-1 rounded border border-red-600/30 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                              >
                                <X className="h-3 w-3" aria-hidden="true" />
                                <span>Reject</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setRegenVariant(variant);
                                  setRegenComment('');
                                }}
                                aria-label={`Request regeneration for ${variant.id}`}
                                className="inline-flex items-center gap-1 rounded border border-amber-600/40 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40"
                              >
                                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                                <span>Regenerate</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Inspectable Exported Job Payload */}
            {exportedPayload && (
              <section className="rounded-lg border border-blue-200 bg-white p-5 dark:border-blue-900/60 dark:bg-[#111827]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Outgoing Generation Job Payload (Inspect Before Sending)
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(JSON.stringify(exportedPayload, null, 2))}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </button>
                </div>
                <pre className="mt-3 max-h-60 overflow-auto rounded border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  {JSON.stringify(exportedPayload, null, 2)}
                </pre>
              </section>
            )}

            {/* Art Job History */}
            <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
              <div className="border-b border-slate-200 px-5 py-3 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Art Generation & Regeneration Job History ({workspace.artJobs.length})
                </h3>
              </div>
              <ul className="divide-y divide-slate-200 text-xs dark:divide-slate-800">
                {workspace.artJobs.map((job) => (
                  <li key={job.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        <span className="font-mono text-slate-500">{job.id}</span> · {job.title}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {job.jobState}{job.previousJobId ? ` · from ${job.previousJobId}` : ''}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-500">
                      Targets: {job.entityIds.join(', ')} · Requested variants: {job.requestedVariants}
                    </div>
                    {job.comments && (
                      <p className="mt-1 text-slate-600 dark:text-slate-400">Feedback: {job.comments}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: ART STYLE EXPLORER (PROVISIONAL 2 GB VRAM TARGET) */}
      {tab === 'styles' && (
        <div className="mt-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300">
            <strong className="text-slate-900 dark:text-slate-100">Provisional Low-End Hardware Target:</strong>{' '}
            {workspace.manifest.vramTargetNote} Compare all {workspace.artStyles.length} candidate directions below side-by-side, click any image to inspect full-size, shortlist favorites, or combine traits into a hybrid candidate before approving the master style gate.
          </div>

          {/* Visual Comparison Contact Sheet */}
          <section className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Side-by-Side Visual Style Comparison ({workspace.artStyles.length} Directions)
              </h2>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Click any thumbnail to inspect full-size
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {workspace.artStyles.map((style) => {
                const orderedSamples = style.sampleVariantIds
                  .map((vid) => workspace.artVariants.find((v) => v.id === vid))
                  .filter((v): v is ArtVariantRecord => Boolean(v));
                const primarySample = orderedSamples[0];
                return (
                  <div
                    key={`gallery-${style.id}`}
                    className={`overflow-hidden rounded-md border bg-slate-50 dark:bg-slate-900/60 ${
                      style.styleState === 'approved'
                        ? 'border-emerald-600 dark:border-emerald-500'
                        : style.styleState === 'shortlisted'
                          ? 'border-blue-500/60 dark:border-blue-400/60'
                          : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {primarySample ? (
                      <button
                        type="button"
                        onClick={() => setLightbox(primarySample)}
                        aria-label={`Inspect ${style.name} full size`}
                        className="group relative block aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-800"
                      >
                        <StudioImage
                          entityId={primarySample.entityId}
                          filename={primarySample.filename}
                          alt={`${style.name} comparison preview`}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                        <span className="absolute right-2 top-2 rounded bg-slate-950/75 p-1 text-white opacity-90 group-hover:opacity-100">
                          <Maximize2 className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </button>
                    ) : (
                      <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 text-xs text-slate-400 dark:bg-slate-800">
                        No sample yet
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <a
                        href={`#style-card-${style.id}`}
                        className="truncate font-semibold text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
                      >
                        {style.name}
                      </a>
                      <StatusText status={style.styleState} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {workspace.artStyles.map((style) => {
              const samples = style.sampleVariantIds
                .map((vid) => workspace.artVariants.find((v) => v.id === vid))
                .filter((v): v is ArtVariantRecord => Boolean(v));
              return (
                <article
                  key={style.id}
                  id={`style-card-${style.id}`}
                  className={`flex flex-col justify-between rounded-lg border bg-white p-5 dark:bg-[#111827] ${
                    style.styleState === 'approved'
                      ? 'border-emerald-600 dark:border-emerald-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-slate-500">
                        {style.id} · rev {style.revision}
                        {samples.length > 0 ? ` · ${samples.length} sample${samples.length === 1 ? '' : 's'}` : ''}
                      </span>
                      <StatusText status={style.styleState} />
                    </div>
                    <h2 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      {style.name}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {style.summary}
                    </p>

                    {samples.length > 0 && (
                      <div
                        className={`mt-3 grid gap-2 ${
                          samples.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                        }`}
                      >
                        {samples.slice(0, 2).map((sv) => (
                          <button
                            key={sv.id}
                            type="button"
                            onClick={() => setLightbox(sv)}
                            aria-label={`Inspect ${style.name} sample ${sv.id} full size`}
                            className="group relative aspect-[4/3] overflow-hidden rounded border border-slate-200 bg-slate-100 text-left dark:border-slate-800 dark:bg-slate-800"
                          >
                            <StudioImage
                              entityId={sv.entityId}
                              filename={sv.filename}
                              alt={`${style.name} sample`}
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                            />
                            <span className="absolute right-2 top-2 rounded bg-slate-950/75 p-1 text-white opacity-85 group-hover:opacity-100">
                              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    <dl className="mt-3 grid grid-cols-2 gap-2 border-y border-slate-200 py-2.5 text-xs dark:border-slate-800">
                      <div>
                        <dt className="text-[11px] text-slate-500">VRAM Estimate</dt>
                        <dd className="font-mono text-slate-800 dark:text-slate-200">{style.vramEstimate}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">Effort / Readability</dt>
                        <dd className="capitalize text-slate-800 dark:text-slate-200">
                          {style.productionEffort} effort · {style.readabilityRating} clarity
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-[11px] text-slate-500">Geometry & Lighting</dt>
                        <dd className="text-slate-700 dark:text-slate-300">
                          {style.geometryBudget} — {style.lightingApproach}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400">Strengths</div>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-400">
                          {style.pros.map((p, i) => <li key={i}>{p}</li>)}
                        </ul>
                      </div>
                      <div>
                        <div className="font-semibold text-amber-700 dark:text-amber-400">Risks</div>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-400">
                          {style.cons.map((c, i) => <li key={i}>{c}</li>)}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStyleState(style.id, style.revision, 'shortlisted')}
                      className="rounded border border-blue-600/40 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                    >
                      Shortlist
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStyleState(style.id, style.revision, 'approved')}
                      className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                    >
                      Approve Master Style
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStyleState(style.id, style.revision, 'rejected')}
                      className="rounded border border-red-600/30 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      Reject
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Combine Style Traits Tool */}
          <form
            onSubmit={handleCombineStyles}
            className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Combine Traits Into New Hybrid Style Candidate
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Pick two or more styles below to merge their prompt conventions, lighting cues, and trade-offs into a new candidate record.
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              {workspace.artStyles.map((s) => (
                <label key={s.id} className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={combineIds.includes(s.id)}
                    onChange={() =>
                      setCombineIds((prev) =>
                        prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id],
                      )
                    }
                  />
                  <span>{s.name}</span>
                </label>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={combineName}
                onChange={(e) => setCombineName(e.target.value)}
                placeholder="Hybrid style name (e.g. Painted Diorama Hybrid)"
                aria-label="Hybrid style name"
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="text"
                value={combineSummary}
                onChange={(e) => setCombineSummary(e.target.value)}
                placeholder="Short rationale for combining these traits..."
                aria-label="Hybrid style summary"
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-3 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Create Hybrid Style Candidate
            </button>
          </form>
        </div>
      )}

      {/* Upload Variant Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="upload-var-title">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 id="upload-var-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Import Concept Variant for {activeEntity?.id}
              </h2>
              <button type="button" onClick={() => setShowUpload(false)} aria-label="Close import variant dialog">
                <X className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Validated upload (.png, .jpg, .webp, max 5 MB). Saved strictly under docs/temp/images/.
            </p>
            <form onSubmit={handleUploadVariant} className="mt-4 space-y-3">
              {uploadError && <p role="alert" className="text-xs font-medium text-red-600">{uploadError}</p>}
              <div>
                <label htmlFor="var-file" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Image File *</label>
                <input
                  id="var-file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="mt-1 block w-full text-xs text-slate-600 dark:text-slate-300"
                />
              </div>
              <div>
                <label htmlFor="var-prompt" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Generation Prompt Used</label>
                <textarea
                  id="var-prompt"
                  rows={2}
                  value={uploadPrompt}
                  onChange={(e) => setUploadPrompt(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="var-prov" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Provenance / Source Batch</label>
                <input
                  id="var-prov"
                  type="text"
                  value={uploadProvenance}
                  onChange={(e) => setUploadProvenance(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="var-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Initial Notes</label>
                <input
                  id="var-notes"
                  type="text"
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowUpload(false)} className="rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300">Cancel</button>
                <button type="submit" disabled={busy} className="rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700">Upload Variant</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Regeneration Feedback Modal */}
      {regenVariant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="regen-title">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h2 id="regen-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Request Regeneration for {regenVariant.id}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              This creates a linked child art job with your feedback while preserving {regenVariant.id} in history.
            </p>
            <textarea
              rows={3}
              value={regenComment}
              onChange={(e) => setRegenComment(e.target.value)}
              placeholder="What should change in the next iteration?"
              aria-label="Regeneration feedback comment"
              className="mt-3 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRegenVariant(null)} className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !regenComment.trim()}
                onClick={() => handleVariantDecision(regenVariant, 'regenerate', regenComment)}
                className="rounded-md bg-amber-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
              >
                Queue Regeneration Job
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {lightbox && (() => {
        const lbStyle = workspace.artStyles.find((s) => s.id === lightbox.artStyleId);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4" role="dialog" aria-modal="true" aria-label="Full size concept preview" onClick={() => setLightbox(null)}>
            <div className="max-h-[92vh] max-w-4xl overflow-hidden rounded-lg bg-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-2.5 text-xs text-slate-200">
                <div className="min-w-0 truncate">
                  {lbStyle && (
                    <span className="mr-2 font-semibold text-white">{lbStyle.name}</span>
                  )}
                  <span className="font-mono text-slate-400">
                    {lightbox.entityId} · {lightbox.id}
                  </span>
                </div>
                <button type="button" onClick={() => setLightbox(null)} aria-label="Close preview" className="p-1 text-slate-400 hover:text-white">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex max-h-[72vh] justify-center overflow-auto bg-slate-950">
                <StudioImage entityId={lightbox.entityId} filename={lightbox.filename} alt={lbStyle ? lbStyle.name : lightbox.id} className="max-h-[72vh] w-auto object-contain" />
              </div>
              <div className="border-t border-slate-800 px-4 py-2.5 text-xs text-slate-300">
                {lbStyle && (
                  <div className="mb-1 font-mono text-[11px] text-slate-400">
                    {lbStyle.vramEstimate} · {lbStyle.geometryBudget} · {lbStyle.lightingApproach}
                  </div>
                )}
                <p className="line-clamp-2 text-slate-300">{lightbox.prompt}</p>
              </div>
            </div>
          </div>
        );
      })()}
    </StudioShell>
  );
}
