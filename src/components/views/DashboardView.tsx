'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  GitBranch,
  Image as ImageIcon,
  Lightbulb,
  Palette,
} from 'lucide-react';
import type { WorkspaceSnapshot } from '@/lib/types';
import { ENTITY_CATEGORIES } from '@/lib/types';
import { useWorkspace } from '@/lib/useWorkspace';
import { StudioShell } from '@/components/StudioShell';
import { StatusText } from '@/components/ui/StatusText';
import { StudioImage } from '@/components/ui/StudioImage';

export function DashboardView({ initialSnapshot }: { initialSnapshot: WorkspaceSnapshot }) {
  const { workspace, refresh, isRefreshing } = useWorkspace(initialSnapshot);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const pendingIdeas = workspace.ideas.filter(
    (i) => i.status === 'under_review' || i.status === 'submitted' || i.status === 'revision_requested',
  );
  const pendingVariants = workspace.artVariants.filter((v) => v.reviewStatus === 'pending');
  const activeEntities = workspace.entities.filter((e) => e.status !== 'archived');
  const acceptedEntities = activeEntities.filter(
    (e) => e.status === 'accepted' || e.status === 'promoted',
  );
  const approvedStyle = workspace.artStyles.find(
    (s) => s.id === workspace.manifest.approvedArtStyleId,
  );
  const shortlistedStyles = workspace.artStyles.filter((s) => s.styleState === 'shortlisted');

  async function quickAcceptIdea(ideaId: string, revision: number) {
    setBusyId(ideaId);
    setBanner(null);
    try {
      const res = await fetch(`/api/ideas/${encodeURIComponent(ideaId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedRevision: revision, action: 'accept' }),
      });
      if (res.ok) {
        setBanner(`Accepted ${ideaId} and persisted to docs/temp/data/ideas/${ideaId}.json.`);
        await refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <StudioShell
      sectionTitle="Dashboard"
      onRefresh={refresh}
      isRefreshing={isRefreshing}
      errorCount={workspace.validation.errorCount}
      pendingReviewCount={pendingIdeas.length}
      primaryAction={
        <Link
          href="/ideas"
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <span>Review Queue</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      }
    >
      {/* Hero Summary */}
      <section className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Tower1 Game Planning Studio
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Explore mechanics, review assistant suggestions, connect camps to unlocks, and approve concept art before runtime implementation. All working records persist in{' '}
            <code className="font-mono text-xs text-slate-800 dark:text-slate-200">docs/temp/</code>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/catalog"
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Open Catalog
          </Link>
          <Link
            href="/exports"
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Export Snapshot
          </Link>
        </div>
      </section>

      {banner && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <span>{banner}</span>
          <button type="button" onClick={() => setBanner(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <section aria-label="Workspace metrics" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Ideas Awaiting Review</span>
            <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {pendingIdeas.length}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {workspace.ideas.length} total ideas · {workspace.ideas.filter((i) => i.status === 'promoted').length} promoted
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Design Catalog Records</span>
            <GitBranch className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {activeEntities.length}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {acceptedEntities.length} accepted · {workspace.relations.length} canonical links
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Graph Validation</span>
            {workspace.validation.errorCount === 0 ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden="true" />
            )}
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {workspace.validation.errorCount === 0 ? 'Clean' : `${workspace.validation.errorCount} Errors`}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {workspace.validation.warningCount} warnings · {workspace.validation.reachableCampaignIds.length} reachable nodes
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Visual Concepts</span>
            <ImageIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {workspace.artVariants.length}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {pendingVariants.length} awaiting review · {workspace.artJobs.length} art jobs
          </p>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Review Queue + Validation + Visual Spotlights */}
        <div className="space-y-6 lg:col-span-7">
          {/* Pending Review Queue */}
          <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Suggestion & Idea Review Queue
              </h2>
              <Link
                href="/ideas"
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                View all ({workspace.ideas.length})
              </Link>
            </div>
            {pendingIdeas.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                All submitted ideas and assistant suggestions have been reviewed.
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {pendingIdeas.map((idea) => (
                  <li key={idea.id} className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-medium text-slate-700 dark:text-slate-300">{idea.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{idea.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{idea.author}</span>
                        <span aria-hidden="true">·</span>
                        <StatusText status={idea.status} />
                      </div>
                      <Link
                        href={`/ideas?select=${encodeURIComponent(idea.id)}`}
                        className="mt-1 block truncate text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
                      >
                        {idea.title}
                      </Link>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                        {idea.summary}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === idea.id}
                        onClick={() => quickAcceptIdea(idea.id, idea.revision)}
                        aria-label={`Accept ${idea.title}`}
                        title="Accept suggestion"
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-600/30 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Accept</span>
                      </button>
                      <Link
                        href={`/ideas?select=${encodeURIComponent(idea.id)}`}
                        className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Inspect
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Concept Art Review Strip */}
          <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Concept Art Variants
              </h2>
              <Link href="/visuals" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                Open Visual Board
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
              {workspace.artVariants.slice(0, 3).map((variant) => {
                const ent = workspace.entities.find((e) => e.id === variant.entityId);
                return (
                  <Link
                    key={variant.id}
                    href={`/visuals?entity=${encodeURIComponent(variant.entityId)}`}
                    className="group overflow-hidden rounded-md border border-slate-200 bg-slate-50 transition-colors hover:border-blue-500/60 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                      <StudioImage
                        entityId={variant.entityId}
                        filename={variant.filename}
                        alt={ent ? `${ent.name} concept variant` : variant.id}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="p-2.5">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {ent?.name || variant.entityId}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{variant.id}</span>
                        <StatusText status={variant.reviewStatus} />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Validation & Dependencies */}
          <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Dependency & Graph Checks
              </h2>
              <Link href="/graph" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                Open Campaign Graph
              </Link>
            </div>
            {workspace.validation.issues.length === 0 ? (
              <div className="flex items-center gap-2.5 px-5 py-4 text-sm text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>No dangling IDs, prerequisite cycles, or unlock-order conflicts detected.</span>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {workspace.validation.issues.slice(0, 6).map((issue) => (
                  <li key={issue.id} className="flex items-start justify-between gap-3 px-5 py-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span
                          className={
                            issue.severity === 'error'
                              ? 'font-semibold text-red-700 dark:text-red-400'
                              : 'font-semibold text-amber-700 dark:text-amber-400'
                          }
                        >
                          {issue.severity.toUpperCase()}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">·</span>
                        <span className="text-slate-600 dark:text-slate-300">{issue.code}</span>
                        <span className="text-slate-400" aria-hidden="true">·</span>
                        <span className="text-slate-500 dark:text-slate-400">{issue.entityId}</span>
                      </div>
                      <p className="mt-1 text-slate-700 dark:text-slate-300">{issue.message}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Art Direction Gate + Catalog Coverage + Review Audit */}
        <div className="space-y-6 lg:col-span-5">
          {/* Art Style Gate */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Palette className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span>Art Direction Gate</span>
              </h2>
              <Link href="/visuals?tab=styles" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                Compare Styles
              </Link>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {approvedStyle ? (
                <>
                  Approved master style: <strong className="text-slate-900 dark:text-slate-100">{approvedStyle.name}</strong> ({approvedStyle.vramEstimate}).
                </>
              ) : (
                <>
                  No master style finalized yet. {shortlistedStyles.length} of {workspace.artStyles.length} candidates shortlisted — do not mass-generate production entity art until approved.
                </>
              )}
            </p>
            <p className="mt-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {workspace.manifest.vramTargetNote}
            </p>
          </section>

          {/* Catalog Coverage */}
          <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Catalog Coverage
              </h2>
              <Link href="/catalog" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                Browse Catalog
              </Link>
            </div>
            <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 dark:divide-slate-800">
              {ENTITY_CATEGORIES.map((cat) => {
                const count = activeEntities.filter((e) => e.entityType === cat.id).length;
                return (
                  <Link
                    key={cat.id}
                    href={`/catalog?category=${cat.id}`}
                    className="flex items-center justify-between px-4 py-2.5 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                      {cat.shortLabel}
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {count}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Recent Activity / Review Log */}
          <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Review History
              </h2>
            </div>
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {workspace.reviews.slice(0, 6).map((rev) => (
                <li key={rev.id} className="px-5 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                      {rev.targetId}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {rev.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-slate-600 dark:text-slate-400">
                    {rev.actor} · <span className="font-medium text-slate-800 dark:text-slate-200">{rev.decision}</span> ({rev.previousStatus} → {rev.nextStatus})
                  </div>
                  {rev.comment && (
                    <p className="mt-1 text-slate-500 dark:text-slate-400">&ldquo;{rev.comment}&rdquo;</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </StudioShell>
  );
}
