'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Link2,
  Plus,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { EntityRecord, RelationType, WorkspaceSnapshot } from '@/lib/types';
import { RELATION_TYPES } from '@/lib/types';
import { useWorkspace } from '@/lib/useWorkspace';
import { StudioShell } from '@/components/StudioShell';
import { StatusText } from '@/components/ui/StatusText';

type GraphTab = 'campaign' | 'skills' | 'timeline' | 'validation';

interface PositionedNode {
  entity: EntityRecord;
  x: number;
  y: number;
  col: number;
  reachable: boolean;
}

export function GraphView({ initialSnapshot }: { initialSnapshot: WorkspaceSnapshot }) {
  const { workspace, refresh, isRefreshing } = useWorkspace(initialSnapshot);
  const [tab, setTab] = useState<GraphTab>('campaign');
  const [zoom, setZoom] = useState(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('CAMP-ROOFTOP');

  // Quick relation creator right inside graph view
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [relType, setRelType] = useState<RelationType>('requires');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeEntities = useMemo(
    () => workspace.entities.filter((e) => e.status !== 'archived'),
    [workspace.entities],
  );

  // Campaign DAG layout: columns by campaignOrder, rows by type (camp -> level -> mission -> reward -> unlock)
  const campaignLayout = useMemo(() => {
    const relevantTypes = new Set(['camp', 'level', 'mission', 'reward', 'tower', 'weapon', 'companion']);
    const nodes = activeEntities.filter((e) => relevantTypes.has(e.entityType));
    const reachableSet = new Set(workspace.validation.reachableCampaignIds);

    const rowBuckets: Record<string, number> = {
      camp: 0,
      level: 1,
      mission: 2,
      reward: 3,
      tower: 4,
      weapon: 4,
      companion: 4,
    };

    const colCounters = new Map<number, number>();
    const positioned: PositionedNode[] = [];
    const byId = new Map<string, PositionedNode>();

    const sorted = [...nodes].sort((a, b) => {
      const ra = rowBuckets[a.entityType] ?? 5;
      const rb = rowBuckets[b.entityType] ?? 5;
      if (ra !== rb) return ra - rb;
      return (a.campaignOrder ?? 99) - (b.campaignOrder ?? 99);
    });

    for (const entity of sorted) {
      const row = rowBuckets[entity.entityType] ?? 4;
      const idx = colCounters.get(row) ?? 0;
      colCounters.set(row, idx + 1);
      const x = 40 + idx * 235;
      const y = 36 + row * 126;
      const item: PositionedNode = {
        entity,
        x,
        y,
        col: idx,
        reachable:
          entity.entityType === 'camp' ||
          entity.entityType === 'level' ||
          entity.entityType === 'mission'
            ? reachableSet.has(entity.id)
            : true,
      };
      positioned.push(item);
      byId.set(entity.id, item);
    }

    const edges = workspace.relations.filter(
      (r) =>
        r.status !== 'archived' &&
        byId.has(r.fromId) &&
        byId.has(r.toId) &&
        ['contains', 'requires', 'grants', 'unlocks'].includes(r.relationType),
    );

    const maxCols = Math.max(4, ...Array.from(colCounters.values()));
    return { positioned, byId, edges, width: maxCols * 240 + 80, height: 670 };
  }, [activeEntities, workspace.relations, workspace.validation.reachableCampaignIds]);

  const skillNodes = useMemo(() => {
    return activeEntities
      .filter((e) => e.entityType === 'skill')
      .sort((a, b) => (a.tier ?? 1) - (b.tier ?? 1));
  }, [activeEntities]);

  const skillBranches = useMemo(() => {
    const groups = new Map<string, EntityRecord[]>();
    for (const sk of skillNodes) {
      const br = sk.branch || 'General';
      if (!groups.has(br)) groups.set(br, []);
      groups.get(br)!.push(sk);
    }
    return Array.from(groups.entries());
  }, [skillNodes]);

  const selectedEntity = activeEntities.find((e) => e.id === selectedNodeId) || null;

  async function handleAddEdge(e: React.FormEvent) {
    e.preventDefault();
    if (!fromId || !toId) return;
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/relations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromId, toId, relationType: relType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || 'Could not add relation.');
        return;
      }
      setMsg(`Added ${fromId} —${relType}→ ${toId} and re-ran validation.`);
      setFromId('');
      setToId('');
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <StudioShell
      sectionTitle="Campaign Graph & Unlock Planner"
      onRefresh={refresh}
      isRefreshing={isRefreshing}
      errorCount={workspace.validation.errorCount}
      primaryAction={
        <Link
          href="/exports"
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <span>Export Validated Snapshot</span>
        </Link>
      }
    >
      {/* Mode Switch & Validation Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900" role="tablist" aria-label="Graph workspace views">
          {(
            [
              { id: 'campaign', label: 'Campaign Graph' },
              { id: 'skills', label: 'Skill Tree' },
              { id: 'timeline', label: 'Unlock Timeline' },
              { id: 'validation', label: `Validation (${workspace.validation.issues.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs">
          {workspace.validation.errorCount === 0 ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>0 graph errors</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-medium text-red-700 dark:text-red-400">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span>{workspace.validation.errorCount} graph error(s)</span>
            </span>
          )}
          <span className="text-slate-400" aria-hidden="true">·</span>
          <span className="font-mono text-slate-600 dark:text-slate-400">
            {workspace.validation.warningCount} warning(s)
          </span>
        </div>
      </div>

      {/* Inline Edge Builder */}
      <form
        onSubmit={handleAddEdge}
        className="mt-4 flex flex-wrap items-end gap-2 rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827]"
      >
        <div className="min-w-[180px] flex-1">
          <label htmlFor="graph-from" className="block text-[11px] font-medium text-slate-500">From Record</label>
          <select
            id="graph-from"
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">Select source...</option>
            {activeEntities.map((e) => (
              <option key={e.id} value={e.id}>{e.id} — {e.name} ({e.entityType})</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="graph-rel" className="block text-[11px] font-medium text-slate-500">Relationship</label>
          <select
            id="graph-rel"
            value={relType}
            onChange={(e) => setRelType(e.target.value as RelationType)}
            className="mt-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            {RELATION_TYPES.map((rt) => (
              <option key={rt.id} value={rt.id}>{rt.label}</option>
            ))}
          </select>
        </div>
        <div className="min-w-[180px] flex-1">
          <label htmlFor="graph-to" className="block text-[11px] font-medium text-slate-500">To Record</label>
          <select
            id="graph-to"
            value={toId}
            onChange={(e) => setToId(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">Select target...</option>
            {activeEntities.map((e) => (
              <option key={e.id} value={e.id}>{e.id} — {e.name} ({e.entityType})</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={busy || !fromId || !toId}
          className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Connect Nodes</span>
        </button>
      </form>

      {msg && (
        <div role="status" className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {err}
        </div>
      )}

      {/* TAB 1: CAMPAIGN GRAPH */}
      {tab === 'campaign' && (
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-8">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 text-xs dark:border-slate-800">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Camps → Levels → Missions → Rewards → Unlocks
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
                  aria-label="Zoom out graph"
                  className="rounded border border-slate-200 p-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="font-mono tabular-nums text-[11px]">{Math.round(zoom * 100)}%</span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                  aria-label="Zoom in graph"
                  className="rounded border border-slate-200 p-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="overflow-auto p-3" data-testid="campaign-graph-canvas">
              <svg
                width={campaignLayout.width * zoom}
                height={campaignLayout.height * zoom}
                viewBox={`0 0 ${campaignLayout.width} ${campaignLayout.height}`}
                className="block"
                role="img"
                aria-label="Interactive campaign progression and unlock dependency graph"
              >
                <defs>
                  <marker id="arrow-solid" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                    <path d="M0,1 L7,4 L0,7 Z" fill="#64748B" />
                  </marker>
                  <marker id="arrow-req" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                    <path d="M0,1 L7,4 L0,7 Z" fill="#2563EB" />
                  </marker>
                </defs>

                {/* Row lane labels */}
                {['Camps', 'Levels', 'Missions', 'Rewards', 'Unlocks'].map((label, idx) => (
                  <text
                    key={label}
                    x={8}
                    y={24 + idx * 126}
                    fontSize={10}
                    fill="#94A3B8"
                    fontFamily="var(--font-mono)"
                  >
                    {label}
                  </text>
                ))}

                {/* Edges */}
                {campaignLayout.edges.map((edge) => {
                  const a = campaignLayout.byId.get(edge.fromId);
                  const b = campaignLayout.byId.get(edge.toId);
                  if (!a || !b) return null;
                  const x1 = a.x + 98;
                  const y1 = a.y + 38;
                  const x2 = b.x + 98;
                  const y2 = b.y + 38;
                  const midY = (y1 + y2) / 2;
                  const isReq = edge.relationType === 'requires';
                  return (
                    <g key={edge.id}>
                      <path
                        d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                        fill="none"
                        stroke={isReq ? '#2563EB' : '#94A3B8'}
                        strokeWidth={isReq ? 1.8 : 1.3}
                        strokeDasharray={isReq ? '4 3' : undefined}
                        markerEnd={isReq ? 'url(#arrow-req)' : 'url(#arrow-solid)'}
                        opacity={0.75}
                      />
                    </g>
                  );
                })}

                {/* Nodes */}
                {campaignLayout.positioned.map((node) => {
                  const isSel = selectedNodeId === node.entity.id;
                  const isOptional = node.entity.mandatory === false;
                  return (
                    <g
                      key={node.entity.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      onClick={() => setSelectedNodeId(node.entity.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        width={196}
                        height={74}
                        rx={6}
                        strokeWidth={isSel ? 2 : 1.2}
                        strokeDasharray={isOptional ? '5 3' : undefined}
                        className={
                          !node.reachable
                            ? 'fill-red-50 stroke-red-600 dark:fill-red-950/50 dark:stroke-red-500'
                            : isSel
                              ? 'fill-blue-50 stroke-blue-600 dark:fill-blue-950/70 dark:stroke-blue-400'
                              : 'fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700'
                        }
                      />
                      <text x={10} y={20} fontSize={10} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
                        {node.entity.id} · {node.entity.entityType}
                      </text>
                      <text x={10} y={40} fontSize={12} fontWeight={600} className="fill-slate-900 dark:fill-slate-100">
                        {node.entity.name.length > 24
                          ? `${node.entity.name.slice(0, 23)}…`
                          : node.entity.name}
                      </text>
                      <text x={10} y={59} fontSize={10} className="fill-slate-500 dark:fill-slate-400">
                        {node.entity.campaignOrder !== undefined ? `Step ${node.entity.campaignOrder}` : node.entity.status}
                        {isOptional ? ' · Optional' : ''}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right Node Inspector */}
          <aside className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] lg:col-span-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Selected Node Inspector
            </h2>
            {!selectedEntity ? (
              <p className="mt-3 text-xs text-slate-500">Click any node in the graph to inspect links.</p>
            ) : (
              <div className="mt-3 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                    <span>{selectedEntity.id} · {selectedEntity.entityType}</span>
                    <StatusText status={selectedEntity.status} />
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                    {selectedEntity.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {selectedEntity.summary}
                  </p>
                </div>

                <div className="space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    Outbound ({(workspace.relationIndex.outbound[selectedEntity.id] || []).length})
                  </div>
                  {(workspace.relationIndex.outbound[selectedEntity.id] || []).map((r) => (
                    <div key={r.id} className="flex items-center gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{r.relationType} → {r.toId}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    Inbound ({(workspace.relationIndex.inbound[selectedEntity.id] || []).length})
                  </div>
                  {(workspace.relationIndex.inbound[selectedEntity.id] || []).map((r) => (
                    <div key={r.id} className="flex items-center gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{r.fromId} ({r.relationType})</span>
                    </div>
                  ))}
                </div>

                <Link
                  href={`/catalog?select=${encodeURIComponent(selectedEntity.id)}`}
                  className="inline-block rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Edit in Catalog
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: SKILL TREE */}
      {tab === 'skills' && (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {skillBranches.map(([branch, nodes]) => (
            <section
              key={branch}
              className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
            >
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <GitBranch className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span>{branch} Branch</span>
              </h2>
              <div className="mt-4 space-y-3">
                {nodes.map((sk) => {
                  const prereqs = (workspace.relationIndex.outbound[sk.id] || []).filter(
                    (r) => r.relationType === 'requires',
                  );
                  const enhances = (workspace.relationIndex.outbound[sk.id] || []).filter(
                    (r) => r.relationType === 'enhances',
                  );
                  return (
                    <div
                      key={sk.id}
                      className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/70"
                    >
                      <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                        <span>{sk.id} · Tier {sk.tier ?? 1}</span>
                        <StatusText status={sk.status} />
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {sk.name}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{sk.summary}</p>
                      <div className="mt-2 space-y-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {prereqs.length > 0 && (
                          <div>Requires: {prereqs.map((p) => p.toId).join(', ')}</div>
                        )}
                        {enhances.length > 0 && (
                          <div>Enhances: {enhances.map((e) => e.toId).join(', ')}</div>
                        )}
                        {sk.exclusiveGroup && (
                          <div className="text-amber-700 dark:text-amber-400">
                            Mutually Exclusive Group: {sk.exclusiveGroup}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 3: UNLOCK TIMELINE */}
      {tab === 'timeline' && (
        <section className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Step</th>
                <th className="px-4 py-3 font-semibold">Source Mission / Camp</th>
                <th className="px-4 py-3 font-semibold">Progression</th>
                <th className="px-4 py-3 font-semibold">Unlocked Content</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {workspace.validation.unlockTimeline.map((row) => (
                <tr key={row.sourceId}>
                  <td className="px-4 py-3 font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {row.order}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{row.sourceName}</div>
                    <div className="font-mono text-[11px] text-slate-500">{row.sourceId} · {row.sourceType}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {row.mandatory ? 'Mandatory' : 'Optional bonus'}
                  </td>
                  <td className="px-4 py-3">
                    <ul className="space-y-1">
                      {row.unlockedItems.map((u) => (
                        <li key={u.id} className="text-slate-800 dark:text-slate-200">
                          <span className="font-semibold">{u.name}</span>{' '}
                          <span className="font-mono text-[11px] text-slate-500">
                            ({u.id} · {u.entityType}{u.viaRewardId ? ` via ${u.viaRewardId}` : ''})
                          </span>
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* TAB 4: VALIDATION DIAGNOSTICS */}
      {tab === 'validation' && (
        <section className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Live Integrity & Dependency Diagnostics
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Checks duplicate IDs, dangling links, prerequisite cycles, unlocks occurring after required use, campaign reachability, and missing balance fields.
            </p>
          </div>
          {workspace.validation.issues.length === 0 ? (
            <div className="flex items-center gap-2 p-6 text-sm text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>All graph and schema checks passed with zero issues.</span>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Severity</th>
                  <th className="px-4 py-2.5 font-semibold">Rule Code</th>
                  <th className="px-4 py-2.5 font-semibold">Record / Path</th>
                  <th className="px-4 py-2.5 font-semibold">Diagnostic Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {workspace.validation.issues.map((issue) => (
                  <tr key={issue.id}>
                    <td className="px-4 py-3 font-mono font-semibold">
                      <span
                        className={
                          issue.severity === 'error'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {issue.severity.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{issue.code}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">
                      {issue.entityId} ({issue.fieldPath})
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{issue.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </StudioShell>
  );
}
