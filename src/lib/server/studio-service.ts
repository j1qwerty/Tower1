import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  ArtJobRecord,
  ArtStyleRecord,
  ArtVariantRecord,
  CommentRecord,
  DocProposalRecord,
  EntityCategory,
  EntityRecord,
  ExportedContentSnapshot,
  IdeaRecord,
  RecordStatus,
  RelationRecord,
  RelationType,
  ReviewRecord,
  StudioManifest,
  SubProposal,
  WorkspaceSnapshot,
} from '@/lib/types';
import { ENTITY_CATEGORIES } from '@/lib/types';
import {
  ALLOWED_IMAGE_MIMES,
  assertSafeFilename,
  assertSafeId,
  getDocsRoot,
  resolveBaselineDocPath,
  resolveTempPath,
  validateImageUpload,
} from './paths';
import {
  atomicWriteFile,
  atomicWriteJson,
  ConflictError,
  DependencyError,
  ensureTempLayout,
  type FileMutation,
  NotFoundError,
  readAllJsonInDir,
  readJsonFile,
  recoverPendingTransactions,
  runTransactionalMutations,
  ValidationInputError,
} from './fs-store';
import { buildBidirectionalIndex, validateWorkspaceGraph } from './validation';
import {
  SEED_ART_JOBS,
  SEED_ART_STYLES,
  SEED_ART_VARIANTS,
  SEED_COMMENTS,
  SEED_DOC_PROPOSALS,
  SEED_ENTITIES,
  SEED_IDEAS,
  SEED_RELATIONS,
  SEED_REVIEWS,
} from './seed-data';

const SCHEMA_VERSION = '1.0.0';
const STUDIO_VERSION = '0.1.0';

function nowIso(): string {
  return new Date().toISOString();
}

function makeShortId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function entityPath(entityType: EntityCategory, id: string, overrideRoot?: string): string {
  assertSafeId(entityType, 'entityType');
  assertSafeId(id, 'entityId');
  return resolveTempPath(['data', 'entities', entityType, `${id}.json`], overrideRoot);
}

function ideaPath(id: string, overrideRoot?: string): string {
  assertSafeId(id, 'ideaId');
  return resolveTempPath(['data', 'ideas', `${id}.json`], overrideRoot);
}

function relationPath(id: string, overrideRoot?: string): string {
  assertSafeId(id, 'relationId');
  return resolveTempPath(['data', 'relations', `${id}.json`], overrideRoot);
}

function commentPath(id: string, overrideRoot?: string): string {
  assertSafeId(id, 'commentId');
  return resolveTempPath(['data', 'comments', `${id}.json`], overrideRoot);
}

function reviewPath(id: string, overrideRoot?: string): string {
  assertSafeId(id, 'reviewId');
  return resolveTempPath(['data', 'reviews', `${id}.json`], overrideRoot);
}

function artJobPath(id: string, overrideRoot?: string): string {
  assertSafeId(id, 'artJobId');
  return resolveTempPath(['data', 'art-jobs', `${id}.json`], overrideRoot);
}

function artVariantPath(id: string, overrideRoot?: string): string {
  assertSafeId(id, 'artVariantId');
  return resolveTempPath(['data', 'art-variants', `${id}.json`], overrideRoot);
}

function artStylePath(id: string, overrideRoot?: string): string {
  assertSafeId(id, 'artStyleId');
  return resolveTempPath(['data', 'art-styles', `${id}.json`], overrideRoot);
}

function docProposalPath(id: string, overrideRoot?: string): string {
  assertSafeId(id, 'docProposalId');
  return resolveTempPath(['data', 'doc-proposals', `${id}.json`], overrideRoot);
}

function manifestPath(overrideRoot?: string): string {
  return resolveTempPath(['data', 'manifest.json'], overrideRoot);
}

function buildManifest(overrideRoot?: string, approvedArtStyleId?: string | null): StudioManifest {
  const existing = readJsonFile<StudioManifest>(manifestPath(overrideRoot));
  const ideas = readAllJsonInDir<IdeaRecord>(resolveTempPath(['data', 'ideas'], overrideRoot));
  const entities = readAllJsonInDir<EntityRecord>(resolveTempPath(['data', 'entities'], overrideRoot));
  const relations = readAllJsonInDir<RelationRecord>(resolveTempPath(['data', 'relations'], overrideRoot));
  const comments = readAllJsonInDir<CommentRecord>(resolveTempPath(['data', 'comments'], overrideRoot));
  const reviews = readAllJsonInDir<ReviewRecord>(resolveTempPath(['data', 'reviews'], overrideRoot));
  const artJobs = readAllJsonInDir<ArtJobRecord>(resolveTempPath(['data', 'art-jobs'], overrideRoot));
  const artVariants = readAllJsonInDir<ArtVariantRecord>(resolveTempPath(['data', 'art-variants'], overrideRoot));
  const artStyles = readAllJsonInDir<ArtStyleRecord>(resolveTempPath(['data', 'art-styles'], overrideRoot));
  const docProposals = readAllJsonInDir<DocProposalRecord>(resolveTempPath(['data', 'doc-proposals'], overrideRoot));

  const resolvedStyleId =
    approvedArtStyleId !== undefined
      ? approvedArtStyleId
      : existing?.approvedArtStyleId ?? artStyles.find((s) => s.styleState === 'approved')?.id ?? null;

  return {
    schemaVersion: SCHEMA_VERSION,
    studioVersion: STUDIO_VERSION,
    relationshipAuthority: 'canonical_relations',
    updatedAt: nowIso(),
    vramTargetNote: 'Provisional 2 GB dedicated VRAM baseline — validate on real gameplay benchmarks before production lock.',
    approvedArtStyleId: resolvedStyleId,
    counts: {
      ideas: ideas.length,
      entities: entities.length,
      relations: relations.length,
      comments: comments.length,
      reviews: reviews.length,
      artJobs: artJobs.length,
      artVariants: artVariants.length,
      artStyles: artStyles.length,
      docProposals: docProposals.length,
    },
  };
}

export function refreshManifest(overrideRoot?: string, approvedArtStyleId?: string | null): StudioManifest {
  const manifest = buildManifest(overrideRoot, approvedArtStyleId);
  atomicWriteJson(manifestPath(overrideRoot), manifest);
  return manifest;
}

export function ensureSeeded(overrideRoot?: string, skipSeed = false): void {
  ensureTempLayout(overrideRoot);
  const mPath = manifestPath(overrideRoot);
  if (fs.existsSync(mPath)) return;

  if (skipSeed) {
    refreshManifest(overrideRoot, null);
    return;
  }

  const mutations: FileMutation[] = [];
  for (const idea of SEED_IDEAS) {
    mutations.push({ type: 'write', filePath: ideaPath(idea.id, overrideRoot), data: idea });
  }
  for (const entity of SEED_ENTITIES) {
    mutations.push({ type: 'write', filePath: entityPath(entity.entityType, entity.id, overrideRoot), data: entity });
  }
  for (const rel of SEED_RELATIONS) {
    mutations.push({ type: 'write', filePath: relationPath(rel.id, overrideRoot), data: rel });
  }
  for (const cmt of SEED_COMMENTS) {
    mutations.push({ type: 'write', filePath: commentPath(cmt.id, overrideRoot), data: cmt });
  }
  for (const rev of SEED_REVIEWS) {
    mutations.push({ type: 'write', filePath: reviewPath(rev.id, overrideRoot), data: rev });
  }
  for (const job of SEED_ART_JOBS) {
    mutations.push({ type: 'write', filePath: artJobPath(job.id, overrideRoot), data: job });
  }
  for (const variant of SEED_ART_VARIANTS) {
    mutations.push({ type: 'write', filePath: artVariantPath(variant.id, overrideRoot), data: variant });
  }
  for (const style of SEED_ART_STYLES) {
    mutations.push({ type: 'write', filePath: artStylePath(style.id, overrideRoot), data: style });
  }
  for (const prop of SEED_DOC_PROPOSALS) {
    mutations.push({ type: 'write', filePath: docProposalPath(prop.id, overrideRoot), data: prop });
  }

  runTransactionalMutations(mutations, overrideRoot);
  refreshManifest(overrideRoot, null);
}

function findEntityById(id: string, overrideRoot?: string): { entity: EntityRecord; filePath: string } | null {
  assertSafeId(id, 'entityId');
  const entitiesDir = resolveTempPath(['data', 'entities'], overrideRoot);
  for (const cat of ENTITY_CATEGORIES) {
    const candidate = path.join(entitiesDir, cat.id, `${id}.json`);
    if (fs.existsSync(candidate)) {
      const parsed = readJsonFile<EntityRecord>(candidate);
      if (parsed) return { entity: parsed, filePath: candidate };
    }
  }
  return null;
}

export function getWorkspaceSnapshot(overrideRoot?: string): WorkspaceSnapshot {
  recoverPendingTransactions(overrideRoot);
  ensureSeeded(overrideRoot);

  const ideas = readAllJsonInDir<IdeaRecord>(resolveTempPath(['data', 'ideas'], overrideRoot)).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
  const entities = readAllJsonInDir<EntityRecord>(resolveTempPath(['data', 'entities'], overrideRoot)).sort((a, b) =>
    a.id.localeCompare(b.id),
  );
  const relations = readAllJsonInDir<RelationRecord>(resolveTempPath(['data', 'relations'], overrideRoot)).sort((a, b) =>
    a.id.localeCompare(b.id),
  );
  const comments = readAllJsonInDir<CommentRecord>(resolveTempPath(['data', 'comments'], overrideRoot)).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const reviews = readAllJsonInDir<ReviewRecord>(resolveTempPath(['data', 'reviews'], overrideRoot)).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const artJobs = readAllJsonInDir<ArtJobRecord>(resolveTempPath(['data', 'art-jobs'], overrideRoot)).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const artVariants = readAllJsonInDir<ArtVariantRecord>(resolveTempPath(['data', 'art-variants'], overrideRoot)).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const artStyles = readAllJsonInDir<ArtStyleRecord>(resolveTempPath(['data', 'art-styles'], overrideRoot)).sort((a, b) =>
    a.id.localeCompare(b.id),
  );
  const docProposals = readAllJsonInDir<DocProposalRecord>(resolveTempPath(['data', 'doc-proposals'], overrideRoot)).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );

  const manifest = buildManifest(overrideRoot);
  const relationIndex = buildBidirectionalIndex(relations);
  const validation = validateWorkspaceGraph(entities, relations, ideas);

  return {
    manifest,
    ideas,
    entities,
    relations,
    comments,
    reviews,
    artJobs,
    artVariants,
    artStyles,
    docProposals,
    validation,
    relationIndex,
  };
}

// ============================================================================
// IDEAS & SUGGESTIONS
// ============================================================================

export interface CreateIdeaInput {
  id?: string;
  title: string;
  category: EntityCategory | 'general';
  summary: string;
  description?: string;
  gameplayPurpose?: string;
  advantages?: string[];
  disadvantages?: string[];
  alternatives?: string[];
  complexity?: 'low' | 'medium' | 'high';
  playabilityImpact?: 'low' | 'medium' | 'high';
  needsVisualExploration?: boolean;
  needsFurtherExploration?: boolean;
  visualBrief?: string;
  linkedEntityIds?: string[];
  subProposals?: SubProposal[];
  author?: string;
  source?: 'user' | 'assistant' | 'import';
  status?: RecordStatus;
}

export function createIdea(input: CreateIdeaInput, overrideRoot?: string): IdeaRecord {
  ensureSeeded(overrideRoot);
  if (!input.title || !input.title.trim()) {
    throw new ValidationInputError('Idea title is required.');
  }
  if (!input.summary || !input.summary.trim()) {
    throw new ValidationInputError('Idea summary is required.');
  }

  const id = input.id ? assertSafeId(input.id, 'ideaId') : makeShortId('IDEA');
  const filePath = ideaPath(id, overrideRoot);
  if (fs.existsSync(filePath)) {
    throw new ValidationInputError(`Idea "${id}" already exists.`);
  }

  const now = nowIso();
  const record: IdeaRecord = {
    id,
    kind: 'idea',
    schemaVersion: SCHEMA_VERSION,
    revision: 1,
    author: input.author?.trim() || 'user',
    source: input.source || 'user',
    createdAt: now,
    updatedAt: now,
    status: input.status || (input.source === 'assistant' ? 'under_review' : 'draft'),
    title: input.title.trim(),
    category: input.category || 'general',
    summary: input.summary.trim(),
    description: (input.description || '').trim(),
    gameplayPurpose: (input.gameplayPurpose || '').trim(),
    advantages: input.advantages || [],
    disadvantages: input.disadvantages || [],
    alternatives: input.alternatives || [],
    complexity: input.complexity || 'medium',
    playabilityImpact: input.playabilityImpact || 'medium',
    needsVisualExploration: Boolean(input.needsVisualExploration),
    needsFurtherExploration: Boolean(input.needsFurtherExploration),
    visualBrief: (input.visualBrief || '').trim(),
    linkedEntityIds: input.linkedEntityIds || [],
    subProposals: input.subProposals || [],
  };

  atomicWriteJson(filePath, record);
  refreshManifest(overrideRoot);
  return record;
}

export function updateIdea(
  id: string,
  expectedRevision: number,
  patch: Partial<Omit<IdeaRecord, 'id' | 'kind' | 'schemaVersion' | 'revision' | 'createdAt'>>,
  overrideRoot?: string,
): IdeaRecord {
  ensureSeeded(overrideRoot);
  const filePath = ideaPath(id, overrideRoot);
  const current = readJsonFile<IdeaRecord>(filePath);
  if (!current) throw new NotFoundError(`Idea "${id}" not found.`);

  if (current.revision !== expectedRevision) {
    throw new ConflictError(
      `Revision conflict on ${id}: expected rev ${expectedRevision}, but disk is at rev ${current.revision}.`,
      expectedRevision,
      current.revision,
      current,
    );
  }

  const updated: IdeaRecord = {
    ...current,
    ...patch,
    id: current.id,
    kind: 'idea',
    schemaVersion: current.schemaVersion,
    revision: current.revision + 1,
    updatedAt: nowIso(),
  };

  if (!updated.title.trim()) throw new ValidationInputError('Idea title cannot be empty.');
  atomicWriteJson(filePath, updated);
  refreshManifest(overrideRoot);
  return updated;
}

export type IdeaReviewAction =
  | 'accept'
  | 'reject'
  | 'request_changes'
  | 'defer'
  | 'reopen'
  | 'archive'
  | 'promote_to_entity'
  | 'toggle_subproposal'
  | 'undo_last_review';

export function reviewIdea(
  id: string,
  expectedRevision: number,
  action: IdeaReviewAction,
  options: {
    actor?: string;
    comment?: string;
    subProposalId?: string;
    subProposalStatus?: 'pending' | 'accepted' | 'rejected';
    targetEntityType?: EntityCategory;
  } = {},
  overrideRoot?: string,
): { idea: IdeaRecord; review?: ReviewRecord; createdEntity?: EntityRecord; createdComment?: CommentRecord } {
  ensureSeeded(overrideRoot);
  const filePath = ideaPath(id, overrideRoot);
  const current = readJsonFile<IdeaRecord>(filePath);
  if (!current) throw new NotFoundError(`Idea "${id}" not found.`);

  if (current.revision !== expectedRevision) {
    throw new ConflictError(
      `Revision conflict on ${id}: expected rev ${expectedRevision}, disk is rev ${current.revision}.`,
      expectedRevision,
      current.revision,
      current,
    );
  }

  const actor = options.actor?.trim() || 'user';
  const now = nowIso();
  const mutations: FileMutation[] = [];

  if (action === 'undo_last_review') {
    const reviews = readAllJsonInDir<ReviewRecord>(resolveTempPath(['data', 'reviews'], overrideRoot))
      .filter((r) => r.targetId === id && r.targetKind === 'idea' && r.snapshotBefore)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const latest = reviews[0];
    if (!latest || !latest.snapshotBefore) {
      throw new ValidationInputError(`No undoable review snapshot found for ${id}.`);
    }
    const restoredBase = latest.snapshotBefore as unknown as IdeaRecord;
    const restored: IdeaRecord = {
      ...restoredBase,
      revision: current.revision + 1,
      updatedAt: now,
    };
    const undoRev: ReviewRecord = {
      id: makeShortId('REV'),
      schemaVersion: SCHEMA_VERSION,
      targetId: id,
      targetKind: 'idea',
      actor,
      decision: 'undo',
      previousStatus: current.status,
      nextStatus: restored.status,
      previousRevision: current.revision,
      nextRevision: restored.revision,
      comment: options.comment || `Reverted review ${latest.id}`,
      createdAt: now,
    };
    mutations.push({ type: 'write', filePath, data: restored });
    mutations.push({ type: 'write', filePath: reviewPath(undoRev.id, overrideRoot), data: undoRev });
    runTransactionalMutations(mutations, overrideRoot);
    refreshManifest(overrideRoot);
    return { idea: restored, review: undoRev };
  }

  if (action === 'toggle_subproposal') {
    if (!options.subProposalId || !options.subProposalStatus) {
      throw new ValidationInputError('subProposalId and subProposalStatus are required.');
    }
    const nextSubs = current.subProposals.map((sp) =>
      sp.id === options.subProposalId ? { ...sp, status: options.subProposalStatus! } : sp,
    );
    const updated: IdeaRecord = {
      ...current,
      subProposals: nextSubs,
      revision: current.revision + 1,
      updatedAt: now,
    };
    const rev: ReviewRecord = {
      id: makeShortId('REV'),
      schemaVersion: SCHEMA_VERSION,
      targetId: id,
      targetKind: 'idea',
      actor,
      decision: `subproposal:${options.subProposalId}:${options.subProposalStatus}`,
      previousStatus: current.status,
      nextStatus: updated.status,
      previousRevision: current.revision,
      nextRevision: updated.revision,
      comment: options.comment,
      createdAt: now,
      snapshotBefore: current as unknown as Record<string, unknown>,
    };
    mutations.push({ type: 'write', filePath, data: updated });
    mutations.push({ type: 'write', filePath: reviewPath(rev.id, overrideRoot), data: rev });
    runTransactionalMutations(mutations, overrideRoot);
    refreshManifest(overrideRoot);
    return { idea: updated, review: rev };
  }

  let nextStatus: RecordStatus = current.status;
  let createdEntity: EntityRecord | undefined;

  if (action === 'accept') nextStatus = 'accepted';
  else if (action === 'reject') nextStatus = 'rejected';
  else if (action === 'request_changes') {
    if (!options.comment || !options.comment.trim()) {
      throw new ValidationInputError('Requesting changes requires an explicit comment.');
    }
    nextStatus = 'revision_requested';
  } else if (action === 'defer') nextStatus = 'deferred';
  else if (action === 'reopen') nextStatus = 'under_review';
  else if (action === 'archive') nextStatus = 'archived';
  else if (action === 'promote_to_entity') {
    if (current.status === 'rejected' || current.status === 'deferred' || current.status === 'archived') {
      throw new ValidationInputError(`Cannot promote an idea in status "${current.status}".`);
    }
    nextStatus = 'promoted';
    const entityType: EntityCategory =
      options.targetEntityType || (current.category === 'general' ? 'story' : current.category);
    const catMeta = ENTITY_CATEGORIES.find((c) => c.id === entityType);
    const entId = makeShortId(catMeta?.idPrefix || 'ENT');
    createdEntity = {
      id: entId,
      kind: 'entity',
      entityType,
      schemaVersion: SCHEMA_VERSION,
      revision: 1,
      author: actor,
      source: current.source,
      createdAt: now,
      updatedAt: now,
      status: 'accepted',
      name: current.title,
      summary: current.summary,
      description: current.description || current.summary,
      tags: ['from-idea', current.category],
      attributes:
        entityType === 'tower'
          ? { cost: 80, range: 3.0, cadenceSec: 1.2, damage: 20 }
          : entityType === 'enemy'
            ? { health: 100, armor: 10, speed: 1.5, movementClass: 'ground' }
            : {},
      needsConceptArt: current.needsVisualExploration,
      visualBrief: current.visualBrief,
    };
    mutations.push({
      type: 'write',
      filePath: entityPath(entityType, entId, overrideRoot),
      data: createdEntity,
    });
    // Create canonical relation linking promoted entity back to idea or existing linked entities
    for (const linkedId of current.linkedEntityIds) {
      const rel: RelationRecord = {
        id: makeShortId('REL'),
        kind: 'relation',
        schemaVersion: SCHEMA_VERSION,
        revision: 1,
        author: actor,
        source: 'user',
        createdAt: now,
        updatedAt: now,
        status: 'accepted',
        fromId: entId,
        toId: linkedId,
        relationType: 'references',
        note: `Carried over from promoted idea ${current.id}`,
      };
      mutations.push({ type: 'write', filePath: relationPath(rel.id, overrideRoot), data: rel });
    }
  }

  const updatedIdea: IdeaRecord = {
    ...current,
    status: nextStatus,
    revision: current.revision + 1,
    updatedAt: now,
    rejectionReason: action === 'reject' ? options.comment?.trim() || current.rejectionReason : current.rejectionReason,
    promotedEntityId: createdEntity ? createdEntity.id : current.promotedEntityId,
    linkedEntityIds: createdEntity
      ? Array.from(new Set([...current.linkedEntityIds, createdEntity.id]))
      : current.linkedEntityIds,
  };

  const review: ReviewRecord = {
    id: makeShortId('REV'),
    schemaVersion: SCHEMA_VERSION,
    targetId: id,
    targetKind: 'idea',
    actor,
    decision: action,
    previousStatus: current.status,
    nextStatus,
    previousRevision: current.revision,
    nextRevision: updatedIdea.revision,
    comment: options.comment?.trim(),
    createdAt: now,
    snapshotBefore: current as unknown as Record<string, unknown>,
  };

  mutations.push({ type: 'write', filePath, data: updatedIdea });
  mutations.push({ type: 'write', filePath: reviewPath(review.id, overrideRoot), data: review });

  let createdComment: CommentRecord | undefined;
  if (options.comment && options.comment.trim()) {
    createdComment = {
      id: makeShortId('CMT'),
      schemaVersion: SCHEMA_VERSION,
      targetId: id,
      targetKind: 'idea',
      author: actor,
      body: options.comment.trim(),
      actionType:
        action === 'reject'
          ? 'reject'
          : action === 'request_changes'
            ? 'request_changes'
            : action === 'accept' || action === 'promote_to_entity'
              ? 'approve'
              : 'comment',
      createdAt: now,
    };
    mutations.push({ type: 'write', filePath: commentPath(createdComment.id, overrideRoot), data: createdComment });
  }

  runTransactionalMutations(mutations, overrideRoot);
  refreshManifest(overrideRoot);
  return { idea: updatedIdea, review, createdEntity, createdComment };
}

export function importSuggestionsBatch(items: CreateIdeaInput[], overrideRoot?: string): IdeaRecord[] {
  ensureSeeded(overrideRoot);
  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationInputError('Batch import requires a non-empty array of suggestion records.');
  }

  const now = nowIso();
  const created: IdeaRecord[] = [];
  const mutations: FileMutation[] = [];

  for (const item of items) {
    if (!item.title || !item.summary) {
      throw new ValidationInputError('Every imported suggestion must include title and summary.');
    }
    const id = item.id ? assertSafeId(item.id, 'ideaId') : makeShortId('IDEA');
    const filePath = ideaPath(id, overrideRoot);
    if (fs.existsSync(filePath)) {
      throw new ValidationInputError(`Suggestion ID "${id}" already exists; refusing to overwrite existing input.`);
    }
    const record: IdeaRecord = {
      id,
      kind: 'idea',
      schemaVersion: SCHEMA_VERSION,
      revision: 1,
      author: item.author?.trim() || 'agent:batch-import',
      source: item.source || 'assistant',
      createdAt: now,
      updatedAt: now,
      status: 'under_review',
      title: item.title.trim(),
      category: item.category || 'general',
      summary: item.summary.trim(),
      description: (item.description || '').trim(),
      gameplayPurpose: (item.gameplayPurpose || '').trim(),
      advantages: item.advantages || [],
      disadvantages: item.disadvantages || [],
      alternatives: item.alternatives || [],
      complexity: item.complexity || 'medium',
      playabilityImpact: item.playabilityImpact || 'medium',
      needsVisualExploration: Boolean(item.needsVisualExploration),
      needsFurtherExploration: Boolean(item.needsFurtherExploration),
      visualBrief: (item.visualBrief || '').trim(),
      linkedEntityIds: item.linkedEntityIds || [],
      subProposals: item.subProposals || [],
    };
    created.push(record);
    mutations.push({ type: 'write', filePath, data: record });
  }

  runTransactionalMutations(mutations, overrideRoot);
  refreshManifest(overrideRoot);
  return created;
}

// ============================================================================
// GAME DESIGN CATALOG ENTITIES
// ============================================================================

export interface CreateEntityInput {
  id?: string;
  entityType: EntityCategory;
  name: string;
  summary: string;
  description?: string;
  tags?: string[];
  attributes?: Record<string, string | number | boolean>;
  campaignOrder?: number;
  mandatory?: boolean;
  tier?: number;
  branch?: string;
  exclusiveGroup?: string;
  needsConceptArt?: boolean;
  visualBrief?: string;
  status?: RecordStatus;
  author?: string;
}

export function createEntity(input: CreateEntityInput, overrideRoot?: string): EntityRecord {
  ensureSeeded(overrideRoot);
  const catMeta = ENTITY_CATEGORIES.find((c) => c.id === input.entityType);
  if (!catMeta) throw new ValidationInputError(`Unknown entity category "${String(input.entityType)}".`);
  if (!input.name?.trim()) throw new ValidationInputError('Entity name is required.');
  if (!input.summary?.trim()) throw new ValidationInputError('Entity summary is required.');

  const id = input.id ? assertSafeId(input.id, 'entityId') : makeShortId(catMeta.idPrefix);
  if (findEntityById(id, overrideRoot)) {
    throw new ValidationInputError(`Entity ID "${id}" already exists.`);
  }

  const now = nowIso();
  const record: EntityRecord = {
    id,
    kind: 'entity',
    entityType: input.entityType,
    schemaVersion: SCHEMA_VERSION,
    revision: 1,
    author: input.author?.trim() || 'user',
    source: 'user',
    createdAt: now,
    updatedAt: now,
    status: input.status || 'draft',
    name: input.name.trim(),
    summary: input.summary.trim(),
    description: (input.description || '').trim(),
    tags: input.tags || [],
    attributes: input.attributes || {},
    campaignOrder: input.campaignOrder,
    mandatory: input.mandatory,
    tier: input.tier,
    branch: input.branch,
    exclusiveGroup: input.exclusiveGroup,
    needsConceptArt: Boolean(input.needsConceptArt),
    visualBrief: (input.visualBrief || '').trim(),
  };

  atomicWriteJson(entityPath(input.entityType, id, overrideRoot), record);
  refreshManifest(overrideRoot);
  return record;
}

export function updateEntity(
  id: string,
  expectedRevision: number,
  patch: Partial<Omit<EntityRecord, 'id' | 'kind' | 'entityType' | 'schemaVersion' | 'revision' | 'createdAt'>>,
  overrideRoot?: string,
): EntityRecord {
  ensureSeeded(overrideRoot);
  const found = findEntityById(id, overrideRoot);
  if (!found) throw new NotFoundError(`Entity "${id}" not found.`);

  if (found.entity.revision !== expectedRevision) {
    throw new ConflictError(
      `Revision conflict on ${id}: expected rev ${expectedRevision}, disk is rev ${found.entity.revision}.`,
      expectedRevision,
      found.entity.revision,
      found.entity,
    );
  }

  const updated: EntityRecord = {
    ...found.entity,
    ...patch,
    id: found.entity.id,
    kind: 'entity',
    entityType: found.entity.entityType,
    schemaVersion: found.entity.schemaVersion,
    revision: found.entity.revision + 1,
    updatedAt: nowIso(),
  };

  if (!updated.name.trim()) throw new ValidationInputError('Entity name cannot be empty.');
  atomicWriteJson(found.filePath, updated);
  refreshManifest(overrideRoot);
  return updated;
}

export function archiveOrDeleteEntity(
  id: string,
  expectedRevision: number,
  mode: 'archive' | 'hard_delete',
  forceResolveDeps = false,
  overrideRoot?: string,
): { mode: 'archive' | 'hard_delete'; entityId: string; resolvedRelationIds: string[] } {
  ensureSeeded(overrideRoot);
  const found = findEntityById(id, overrideRoot);
  if (!found) throw new NotFoundError(`Entity "${id}" not found.`);

  if (found.entity.revision !== expectedRevision) {
    throw new ConflictError(
      `Revision conflict on ${id}: expected rev ${expectedRevision}, disk is rev ${found.entity.revision}.`,
      expectedRevision,
      found.entity.revision,
      found.entity,
    );
  }

  const relations = readAllJsonInDir<RelationRecord>(resolveTempPath(['data', 'relations'], overrideRoot));
  const activeRefs = relations.filter((r) => r.status !== 'archived' && (r.fromId === id || r.toId === id));

  if (activeRefs.length > 0 && !forceResolveDeps) {
    const refSummary = activeRefs.map((r) => `${r.id} (${r.fromId} ${r.relationType} ${r.toId})`);
    throw new DependencyError(
      `Entity "${id}" is referenced by ${activeRefs.length} active relationship(s). Archive or resolve dependencies explicitly first.`,
      refSummary,
    );
  }

  const now = nowIso();
  const mutations: FileMutation[] = [];

  for (const rel of activeRefs) {
    const rPath = relationPath(rel.id, overrideRoot);
    if (mode === 'hard_delete') {
      mutations.push({ type: 'delete', filePath: rPath });
    } else {
      mutations.push({
        type: 'write',
        filePath: rPath,
        data: { ...rel, status: 'archived', revision: rel.revision + 1, updatedAt: now },
      });
    }
  }

  if (mode === 'hard_delete') {
    mutations.push({ type: 'delete', filePath: found.filePath });
  } else {
    mutations.push({
      type: 'write',
      filePath: found.filePath,
      data: {
        ...found.entity,
        status: 'archived',
        revision: found.entity.revision + 1,
        updatedAt: now,
      },
    });
  }

  runTransactionalMutations(mutations, overrideRoot);
  refreshManifest(overrideRoot);
  return { mode, entityId: id, resolvedRelationIds: activeRefs.map((r) => r.id) };
}

// ============================================================================
// CANONICAL RELATIONS
// ============================================================================

export function createRelation(
  input: { fromId: string; toId: string; relationType: RelationType; note?: string; author?: string },
  overrideRoot?: string,
): RelationRecord {
  ensureSeeded(overrideRoot);
  const fromId = assertSafeId(input.fromId, 'fromId');
  const toId = assertSafeId(input.toId, 'toId');
  if (fromId === toId) {
    throw new ValidationInputError('Self-referential relationship is not allowed.');
  }

  const existing = readAllJsonInDir<RelationRecord>(resolveTempPath(['data', 'relations'], overrideRoot));
  const dup = existing.find(
    (r) => r.status !== 'archived' && r.fromId === fromId && r.toId === toId && r.relationType === input.relationType,
  );
  if (dup) {
    throw new ValidationInputError(`Relation ${fromId} ${input.relationType} ${toId} already exists (${dup.id}).`);
  }

  const now = nowIso();
  const rel: RelationRecord = {
    id: makeShortId('REL'),
    kind: 'relation',
    schemaVersion: SCHEMA_VERSION,
    revision: 1,
    author: input.author?.trim() || 'user',
    source: 'user',
    createdAt: now,
    updatedAt: now,
    status: 'accepted',
    fromId,
    toId,
    relationType: input.relationType,
    note: input.note?.trim(),
  };

  atomicWriteJson(relationPath(rel.id, overrideRoot), rel);
  refreshManifest(overrideRoot);
  return rel;
}

export function deleteRelation(id: string, overrideRoot?: string): void {
  ensureSeeded(overrideRoot);
  const rPath = relationPath(id, overrideRoot);
  if (!fs.existsSync(rPath)) throw new NotFoundError(`Relation "${id}" not found.`);
  fs.unlinkSync(rPath);
  refreshManifest(overrideRoot);
}

// ============================================================================
// COMMENTS
// ============================================================================

export function addComment(
  input: {
    targetId: string;
    targetKind: CommentRecord['targetKind'];
    body: string;
    author?: string;
    actionType?: CommentRecord['actionType'];
  },
  overrideRoot?: string,
): CommentRecord {
  ensureSeeded(overrideRoot);
  if (!input.body || !input.body.trim()) {
    throw new ValidationInputError('Comment body cannot be empty.');
  }
  const comment: CommentRecord = {
    id: makeShortId('CMT'),
    schemaVersion: SCHEMA_VERSION,
    targetId: assertSafeId(input.targetId, 'targetId'),
    targetKind: input.targetKind,
    author: input.author?.trim() || 'user',
    body: input.body.trim(),
    actionType: input.actionType || 'comment',
    createdAt: nowIso(),
  };
  atomicWriteJson(commentPath(comment.id, overrideRoot), comment);
  refreshManifest(overrideRoot);
  return comment;
}

// ============================================================================
// VISUAL EXPLORATION: JOBS, VARIANTS, ART STYLES
// ============================================================================

export function createArtJob(
  input: {
    title: string;
    entityIds: string[];
    artStyleId?: string;
    prompt: string;
    constraints?: string;
    requestedVariants?: number;
    comments?: string;
    previousJobId?: string;
    author?: string;
  },
  overrideRoot?: string,
): { job: ArtJobRecord; exportPayload: Record<string, unknown> } {
  ensureSeeded(overrideRoot);
  if (!input.entityIds || input.entityIds.length === 0) {
    throw new ValidationInputError('Select at least one entity or idea for an art generation job.');
  }
  if (!input.prompt?.trim()) {
    throw new ValidationInputError('Visual prompt is required.');
  }

  const entityRevisions: Record<string, number> = {};
  const entityBriefs: { id: string; name: string; revision: number; visualBrief: string }[] = [];

  for (const eid of input.entityIds) {
    const found = findEntityById(eid, overrideRoot);
    if (found) {
      entityRevisions[eid] = found.entity.revision;
      entityBriefs.push({
        id: found.entity.id,
        name: found.entity.name,
        revision: found.entity.revision,
        visualBrief: found.entity.visualBrief,
      });
    } else {
      const idea = readJsonFile<IdeaRecord>(ideaPath(eid, overrideRoot));
      if (!idea) throw new NotFoundError(`Target record "${eid}" not found for art job.`);
      entityRevisions[eid] = idea.revision;
      entityBriefs.push({
        id: idea.id,
        name: idea.title,
        revision: idea.revision,
        visualBrief: idea.visualBrief,
      });
    }
  }

  const now = nowIso();
  const job: ArtJobRecord = {
    id: makeShortId('JOB'),
    kind: 'art_job',
    schemaVersion: SCHEMA_VERSION,
    revision: 1,
    author: input.author?.trim() || 'user',
    source: 'user',
    createdAt: now,
    updatedAt: now,
    status: 'submitted',
    title: input.title?.trim() || `Art Job ${now.slice(0, 10)}`,
    entityIds: input.entityIds,
    entityRevisions,
    artStyleId: input.artStyleId || undefined,
    prompt: input.prompt.trim(),
    constraints:
      input.constraints?.trim() ||
      'Provisional 2 GB VRAM target: crisp silhouette, modular asset readability, neutral backdrop or clear isometric lanes.',
    requestedVariants: Math.min(8, Math.max(1, Number(input.requestedVariants || 2))),
    comments: (input.comments || '').trim(),
    previousJobId: input.previousJobId,
    jobState: 'exported',
  };

  const style = input.artStyleId
    ? readJsonFile<ArtStyleRecord>(artStylePath(input.artStyleId, overrideRoot))
    : null;

  const exportPayload = {
    schemaVersion: SCHEMA_VERSION,
    jobId: job.id,
    createdAt: job.createdAt,
    previousJobId: job.previousJobId || null,
    artStyle: style
      ? { id: style.id, name: style.name, masterPromptTemplate: style.masterPromptTemplate, vramEstimate: style.vramEstimate }
      : null,
    targets: entityBriefs,
    prompt: job.prompt,
    constraints: job.constraints,
    requestedVariants: job.requestedVariants,
    comments: job.comments,
  };

  const exportFilePath = resolveTempPath(['exports', `art-job-${job.id}.json`], overrideRoot);
  runTransactionalMutations(
    [
      { type: 'write', filePath: artJobPath(job.id, overrideRoot), data: job },
      { type: 'write', filePath: exportFilePath, data: exportPayload },
    ],
    overrideRoot,
  );
  refreshManifest(overrideRoot);
  return { job, exportPayload };
}

export function importArtVariant(
  input: {
    entityId: string;
    jobId?: string;
    artStyleId?: string;
    filename: string;
    mimeType?: string;
    prompt: string;
    provenance?: string;
    notes?: string;
    author?: string;
  },
  fileBuffer: Buffer,
  overrideRoot?: string,
): ArtVariantRecord {
  ensureSeeded(overrideRoot);
  const entityId = assertSafeId(input.entityId, 'entityId');
  const found = findEntityById(entityId, overrideRoot);
  if (!found) throw new NotFoundError(`Entity "${entityId}" not found for art variant import.`);

  const { ext, mime } = validateImageUpload(input.filename, fileBuffer.byteLength, input.mimeType);
  const variantId = makeShortId('VAR');
  const canonicalFilename = `${variantId}${ext}`;
  const imgFilePath = resolveTempPath(['images', entityId, canonicalFilename], overrideRoot);

  atomicWriteFile(imgFilePath, fileBuffer);

  const now = nowIso();
  const variant: ArtVariantRecord = {
    id: variantId,
    kind: 'art_variant',
    schemaVersion: SCHEMA_VERSION,
    revision: 1,
    author: input.author?.trim() || 'user',
    source: 'import',
    createdAt: now,
    updatedAt: now,
    status: 'under_review',
    entityId,
    jobId: input.jobId || 'MANUAL-IMPORT',
    artStyleId: input.artStyleId || undefined,
    filename: canonicalFilename,
    mimeType: mime,
    sizeBytes: fileBuffer.byteLength,
    prompt: input.prompt?.trim() || found.entity.visualBrief || found.entity.summary,
    provenance: input.provenance?.trim() || `Manual import (${input.filename})`,
    reviewStatus: 'pending',
    isSelected: false,
    notes: (input.notes || '').trim(),
  };

  atomicWriteJson(artVariantPath(variantId, overrideRoot), variant);
  refreshManifest(overrideRoot);
  return variant;
}

export function reviewArtVariant(
  id: string,
  expectedRevision: number,
  decision: 'approve' | 'reject' | 'select' | 'regenerate',
  comment = '',
  overrideRoot?: string,
): { variant: ArtVariantRecord; regenerationJob?: ArtJobRecord } {
  ensureSeeded(overrideRoot);
  const vPath = artVariantPath(id, overrideRoot);
  const current = readJsonFile<ArtVariantRecord>(vPath);
  if (!current) throw new NotFoundError(`Art variant "${id}" not found.`);

  if (current.revision !== expectedRevision) {
    throw new ConflictError(
      `Revision conflict on ${id}: expected rev ${expectedRevision}, disk is rev ${current.revision}.`,
      expectedRevision,
      current.revision,
      current,
    );
  }

  const now = nowIso();
  const mutations: FileMutation[] = [];

  let reviewStatus = current.reviewStatus;
  let isSelected = current.isSelected;
  let status = current.status;
  let regenerationJob: ArtJobRecord | undefined;

  if (decision === 'approve') {
    reviewStatus = 'approved';
    status = 'accepted';
  } else if (decision === 'reject') {
    reviewStatus = 'rejected';
    status = 'rejected';
    isSelected = false;
  } else if (decision === 'select') {
    reviewStatus = 'approved';
    status = 'accepted';
    isSelected = true;
    // Deselect sibling variants for the same entity (preserving them in history!)
    const allVariants = readAllJsonInDir<ArtVariantRecord>(resolveTempPath(['data', 'art-variants'], overrideRoot));
    for (const sib of allVariants) {
      if (sib.entityId === current.entityId && sib.id !== current.id && sib.isSelected) {
        mutations.push({
          type: 'write',
          filePath: artVariantPath(sib.id, overrideRoot),
          data: { ...sib, isSelected: false, revision: sib.revision + 1, updatedAt: now },
        });
      }
    }
    const foundEnt = findEntityById(current.entityId, overrideRoot);
    if (foundEnt) {
      mutations.push({
        type: 'write',
        filePath: foundEnt.filePath,
        data: {
          ...foundEnt.entity,
          selectedVariantId: current.id,
          revision: foundEnt.entity.revision + 1,
          updatedAt: now,
        },
      });
    }
  } else if (decision === 'regenerate') {
    if (!comment.trim()) {
      throw new ValidationInputError('Regeneration request requires a feedback comment.');
    }
    reviewStatus = 'needs_regeneration';
    status = 'revision_requested';

    const foundEnt = findEntityById(current.entityId, overrideRoot);
    regenerationJob = {
      id: makeShortId('JOB'),
      kind: 'art_job',
      schemaVersion: SCHEMA_VERSION,
      revision: 1,
      author: 'user',
      source: 'user',
      createdAt: now,
      updatedAt: now,
      status: 'submitted',
      title: `Regenerate ${current.entityId} (from ${current.id})`,
      entityIds: [current.entityId],
      entityRevisions: { [current.entityId]: foundEnt?.entity.revision ?? 1 },
      artStyleId: current.artStyleId,
      prompt: `${current.prompt}\n\nRegeneration feedback: ${comment.trim()}`,
      constraints: 'Preserve silhouette clarity and address reviewer comment without overwriting prior variants.',
      requestedVariants: 2,
      comments: comment.trim(),
      previousJobId: current.jobId,
      jobState: 'regenerated',
    };
    mutations.push({ type: 'write', filePath: artJobPath(regenerationJob.id, overrideRoot), data: regenerationJob });
  }

  const updated: ArtVariantRecord = {
    ...current,
    reviewStatus,
    isSelected,
    status,
    notes: comment.trim() ? comment.trim() : current.notes,
    revision: current.revision + 1,
    updatedAt: now,
  };

  mutations.push({ type: 'write', filePath: vPath, data: updated });

  const rev: ReviewRecord = {
    id: makeShortId('REV'),
    schemaVersion: SCHEMA_VERSION,
    targetId: id,
    targetKind: 'art_variant',
    actor: 'user',
    decision,
    previousStatus: current.reviewStatus,
    nextStatus: reviewStatus,
    previousRevision: current.revision,
    nextRevision: updated.revision,
    comment: comment.trim() || undefined,
    createdAt: now,
  };
  mutations.push({ type: 'write', filePath: reviewPath(rev.id, overrideRoot), data: rev });

  if (comment.trim()) {
    const cmt: CommentRecord = {
      id: makeShortId('CMT'),
      schemaVersion: SCHEMA_VERSION,
      targetId: id,
      targetKind: 'art_variant',
      author: 'user',
      body: comment.trim(),
      actionType: decision === 'regenerate' ? 'regenerate' : decision === 'reject' ? 'reject' : 'approve',
      createdAt: now,
    };
    mutations.push({ type: 'write', filePath: commentPath(cmt.id, overrideRoot), data: cmt });
  }

  runTransactionalMutations(mutations, overrideRoot);
  refreshManifest(overrideRoot);
  return { variant: updated, regenerationJob };
}

export function readValidatedConceptImage(
  entityId: string,
  filename: string,
  overrideRoot?: string,
): { buffer: Buffer; mimeType: string } {
  assertSafeId(entityId, 'entityId');
  assertSafeFilename(filename);
  const ext = path.extname(filename).toLowerCase();
  const mimeType = ALLOWED_IMAGE_MIMES[ext];
  if (!mimeType) {
    throw new ValidationInputError(`Unsupported image extension "${ext}".`);
  }
  const fullPath = resolveTempPath(['images', entityId, filename], overrideRoot);
  if (!fs.existsSync(fullPath)) {
    throw new NotFoundError(`Image "${entityId}/${filename}" not found.`);
  }
  return { buffer: fs.readFileSync(fullPath), mimeType };
}

export function updateArtStyleState(
  id: string,
  expectedRevision: number,
  styleState: ArtStyleRecord['styleState'],
  comment?: string,
  overrideRoot?: string,
): ArtStyleRecord {
  ensureSeeded(overrideRoot);
  const sPath = artStylePath(id, overrideRoot);
  const current = readJsonFile<ArtStyleRecord>(sPath);
  if (!current) throw new NotFoundError(`Art style "${id}" not found.`);

  if (current.revision !== expectedRevision) {
    throw new ConflictError(
      `Revision conflict on ${id}: expected rev ${expectedRevision}, disk is rev ${current.revision}.`,
      expectedRevision,
      current.revision,
      current,
    );
  }

  const now = nowIso();
  const mutations: FileMutation[] = [];

  // If approving a style, demote any previously approved style back to shortlisted
  let approvedStyleId: string | null | undefined = undefined;
  if (styleState === 'approved') {
    approvedStyleId = id;
    const allStyles = readAllJsonInDir<ArtStyleRecord>(resolveTempPath(['data', 'art-styles'], overrideRoot));
    for (const s of allStyles) {
      if (s.id !== id && s.styleState === 'approved') {
        mutations.push({
          type: 'write',
          filePath: artStylePath(s.id, overrideRoot),
          data: { ...s, styleState: 'shortlisted', status: 'under_review', revision: s.revision + 1, updatedAt: now },
        });
      }
    }
  } else if (current.styleState === 'approved') {
    approvedStyleId = null;
  }

  const updated: ArtStyleRecord = {
    ...current,
    styleState,
    status: styleState === 'approved' ? 'accepted' : styleState === 'rejected' ? 'rejected' : 'under_review',
    revision: current.revision + 1,
    updatedAt: now,
  };
  mutations.push({ type: 'write', filePath: sPath, data: updated });

  const rev: ReviewRecord = {
    id: makeShortId('REV'),
    schemaVersion: SCHEMA_VERSION,
    targetId: id,
    targetKind: 'art_style',
    actor: 'user',
    decision: styleState,
    previousStatus: current.styleState,
    nextStatus: styleState,
    previousRevision: current.revision,
    nextRevision: updated.revision,
    comment: comment?.trim(),
    createdAt: now,
  };
  mutations.push({ type: 'write', filePath: reviewPath(rev.id, overrideRoot), data: rev });

  runTransactionalMutations(mutations, overrideRoot);
  refreshManifest(overrideRoot, approvedStyleId);
  return updated;
}

export function combineArtStyles(
  sourceIds: string[],
  name: string,
  summary: string,
  overrideRoot?: string,
): ArtStyleRecord {
  ensureSeeded(overrideRoot);
  if (!sourceIds || sourceIds.length < 2) {
    throw new ValidationInputError('Select at least two art styles to combine traits.');
  }
  if (!name.trim()) throw new ValidationInputError('Combined style name is required.');

  const sources: ArtStyleRecord[] = [];
  for (const sid of sourceIds) {
    const s = readJsonFile<ArtStyleRecord>(artStylePath(sid, overrideRoot));
    if (!s) throw new NotFoundError(`Art style "${sid}" not found.`);
    sources.push(s);
  }

  const now = nowIso();
  const combined: ArtStyleRecord = {
    id: makeShortId('STYLE'),
    kind: 'art_style',
    schemaVersion: SCHEMA_VERSION,
    revision: 1,
    author: 'user',
    source: 'user',
    createdAt: now,
    updatedAt: now,
    status: 'under_review',
    name: name.trim(),
    summary: summary.trim() || `Hybrid combining ${sources.map((s) => s.name).join(' + ')}.`,
    description: sources.map((s) => `${s.name}: ${s.summary}`).join('\n\n'),
    vramEstimate: '~1.1–1.5 GB VRAM (provisional hybrid estimate)',
    performanceNotes: sources.map((s) => s.performanceNotes).join(' | '),
    geometryBudget: sources[0].geometryBudget,
    lightingApproach: sources.map((s) => s.lightingApproach).join(' + '),
    pros: Array.from(new Set(sources.flatMap((s) => s.pros))).slice(0, 5),
    cons: Array.from(new Set(sources.flatMap((s) => s.cons))).slice(0, 4),
    productionEffort: 'medium',
    readabilityRating: 'high',
    styleState: 'shortlisted',
    sampleVariantIds: Array.from(new Set(sources.flatMap((s) => s.sampleVariantIds))),
    masterPromptTemplate: sources.map((s) => s.masterPromptTemplate).join(' '),
    combinedFromIds: sourceIds,
  };

  atomicWriteJson(artStylePath(combined.id, overrideRoot), combined);
  refreshManifest(overrideRoot);
  return combined;
}

// ============================================================================
// BASELINE DOCUMENTS & PROPOSALS (READ-ONLY BASELINE, PATCH EXPORT)
// ============================================================================

export interface BaselineDocInfo {
  relativePath: string;
  folder: string;
  title: string;
  sizeBytes: number;
  isPromptArchive: boolean;
}

export function listBaselineDocs(overrideRoot?: string): BaselineDocInfo[] {
  const docsRoot = getDocsRoot(overrideRoot);
  const results: BaselineDocInfo[] = [];

  function walk(dir: string, relDir: string) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      if (relDir === '' && entry.name === 'temp') continue; // Exclude mutable temp folder
      const full = path.join(dir, entry.name);
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(full, rel);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        const content = fs.readFileSync(full, 'utf8');
        const firstHeading = content.match(/^#\s+(.+)$/m)?.[1]?.trim() || entry.name;
        const stat = fs.statSync(full);
        results.push({
          relativePath: rel,
          folder: relDir || 'root',
          title: firstHeading,
          sizeBytes: stat.size,
          isPromptArchive: rel === 'prompt.md',
        });
      }
    }
  }

  walk(docsRoot, '');
  return results.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

export function readBaselineDoc(
  relativeDocPath: string,
  overrideRoot?: string,
): { relativePath: string; content: string; headings: { level: number; text: string }[]; isPromptArchive: boolean } {
  const fullPath = resolveBaselineDocPath(relativeDocPath, overrideRoot);
  if (!fs.existsSync(fullPath)) throw new NotFoundError(`Baseline doc "${relativeDocPath}" not found.`);
  const content = fs.readFileSync(fullPath, 'utf8');
  const headings: { level: number; text: string }[] = [];
  for (const line of content.split('\n')) {
    const m = line.match(/^(#{1,3})\s+(.+)$/);
    if (m) {
      headings.push({ level: m[1].length, text: `${m[1]} ${m[2].trim()}` });
    }
  }
  return {
    relativePath: relativeDocPath,
    content,
    headings,
    isPromptArchive: relativeDocPath === 'prompt.md',
  };
}

export function createDocProposal(
  input: { docPath: string; heading: string; summary: string; proposedMarkdown: string; rationale?: string; author?: string },
  overrideRoot?: string,
): DocProposalRecord {
  ensureSeeded(overrideRoot);
  // Validate that the target doc path is a valid baseline doc (and never mutate it!)
  resolveBaselineDocPath(input.docPath, overrideRoot);
  if (input.docPath === 'prompt.md') {
    throw new ValidationInputError('Original prompt archive (prompt.md) is verbatim read-only and cannot receive rewrite proposals.');
  }
  if (!input.summary?.trim() || !input.proposedMarkdown?.trim()) {
    throw new ValidationInputError('Proposal summary and proposed Markdown content are required.');
  }

  const now = nowIso();
  const proposal: DocProposalRecord = {
    id: makeShortId('DPR'),
    kind: 'doc_proposal',
    schemaVersion: SCHEMA_VERSION,
    revision: 1,
    author: input.author?.trim() || 'user',
    source: 'user',
    createdAt: now,
    updatedAt: now,
    status: 'draft',
    docPath: input.docPath,
    heading: input.heading?.trim() || '# General',
    summary: input.summary.trim(),
    proposedMarkdown: input.proposedMarkdown.trim(),
    rationale: (input.rationale || '').trim(),
  };

  atomicWriteJson(docProposalPath(proposal.id, overrideRoot), proposal);
  refreshManifest(overrideRoot);
  return proposal;
}

export function updateDocProposalStatus(
  id: string,
  expectedRevision: number,
  status: RecordStatus,
  overrideRoot?: string,
): DocProposalRecord {
  ensureSeeded(overrideRoot);
  const pPath = docProposalPath(id, overrideRoot);
  const current = readJsonFile<DocProposalRecord>(pPath);
  if (!current) throw new NotFoundError(`Doc proposal "${id}" not found.`);
  if (current.revision !== expectedRevision) {
    throw new ConflictError(
      `Revision conflict on ${id}: expected rev ${expectedRevision}, disk is rev ${current.revision}.`,
      expectedRevision,
      current.revision,
      current,
    );
  }
  const updated: DocProposalRecord = {
    ...current,
    status,
    revision: current.revision + 1,
    updatedAt: nowIso(),
  };
  atomicWriteJson(pPath, updated);
  refreshManifest(overrideRoot);
  return updated;
}

export function exportDocPatch(
  proposalIds?: string[],
  overrideRoot?: string,
): { filename: string; markdownPatch: string; proposalCount: number } {
  ensureSeeded(overrideRoot);
  const all = readAllJsonInDir<DocProposalRecord>(resolveTempPath(['data', 'doc-proposals'], overrideRoot));
  const selected = proposalIds?.length
    ? all.filter((p) => proposalIds.includes(p.id))
    : all.filter((p) => p.status === 'accepted' || p.status === 'promoted');

  const lines: string[] = [
    '# Tower1 Reviewed Documentation Patch',
    '',
    `Generated: ${nowIso()}`,
    `Baseline docs modified automatically: None (apply manually on reviewed branch commit)`,
    '',
  ];

  if (selected.length === 0) {
    lines.push('_No accepted documentation proposals selected for export._');
  } else {
    for (const p of selected) {
      lines.push(`## Proposal ${p.id} — \`docs/${p.docPath}\``);
      lines.push(`- **Target Heading:** ${p.heading}`);
      lines.push(`- **Status:** ${p.status} (rev ${p.revision})`);
      lines.push(`- **Summary:** ${p.summary}`);
      if (p.rationale) lines.push(`- **Rationale:** ${p.rationale}`);
      lines.push('');
      lines.push('```markdown');
      lines.push(p.proposedMarkdown);
      lines.push('```');
      lines.push('');
    }
  }

  const markdownPatch = lines.join('\n');
  const filename = `doc-patch-${Date.now()}.md`;
  const outPath = resolveTempPath(['exports', filename], overrideRoot);
  atomicWriteFile(outPath, markdownPatch);

  return { filename, markdownPatch, proposalCount: selected.length };
}

// ============================================================================
// APPROVED CONTENT SNAPSHOT EXPORT & ROUND-TRIP IMPORT (STU-10, STU-16)
// ============================================================================

export function exportApprovedSnapshot(
  overrideRoot?: string,
): { filename: string; snapshot: ExportedContentSnapshot } {
  ensureSeeded(overrideRoot);
  const workspace = getWorkspaceSnapshot(overrideRoot);

  // Strict boundary: ONLY accepted or promoted entities enter the immutable export snapshot
  const approvedEntities = workspace.entities
    .filter((e) => e.status === 'accepted' || e.status === 'promoted')
    .sort((a, b) => a.id.localeCompare(b.id));
  const approvedEntityIds = new Set(approvedEntities.map((e) => e.id));

  // Only relations whose endpoints are BOTH approved entities enter the snapshot
  const approvedRelations = workspace.relations
    .filter((r) => r.status !== 'archived' && approvedEntityIds.has(r.fromId) && approvedEntityIds.has(r.toId))
    .sort((a, b) => a.id.localeCompare(b.id));

  const approvedArtVariants = workspace.artVariants
    .filter((v) => v.reviewStatus === 'approved' && approvedEntityIds.has(v.entityId))
    .sort((a, b) => a.id.localeCompare(b.id));

  const subValidation = validateWorkspaceGraph(approvedEntities, approvedRelations, []);

  const payloadWithoutHash = {
    schemaVersion: SCHEMA_VERSION,
    approvedArtStyleId: workspace.manifest.approvedArtStyleId,
    sourceManifest: approvedEntities.map((e) => ({
      entityId: e.id,
      entityType: e.entityType,
      revision: e.revision,
      status: e.status,
    })),
    entities: approvedEntities,
    relations: approvedRelations,
    approvedArtVariants,
    validationSummary: {
      valid: subValidation.valid,
      errorCount: subValidation.errorCount,
      warningCount: subValidation.warningCount,
    },
  };

  const contentHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(payloadWithoutHash))
    .digest('hex');

  const snapshot: ExportedContentSnapshot = {
    ...payloadWithoutHash,
    exportedAt: nowIso(),
    contentHash,
  };

  const filename = `approved-snapshot-${Date.now()}.json`;
  atomicWriteJson(resolveTempPath(['exports', filename], overrideRoot), snapshot);
  return { filename, snapshot };
}

export function importSnapshotRoundTrip(
  snapshot: ExportedContentSnapshot,
  overrideRoot?: string,
): { importedEntities: number; importedRelations: number } {
  ensureSeeded(overrideRoot);
  if (!snapshot || snapshot.schemaVersion !== SCHEMA_VERSION || !Array.isArray(snapshot.entities)) {
    throw new ValidationInputError('Invalid snapshot schema or missing entities array.');
  }

  const mutations: FileMutation[] = [];
  for (const entity of snapshot.entities) {
    assertSafeId(entity.id, 'entityId');
    assertSafeId(entity.entityType, 'entityType');
    mutations.push({
      type: 'write',
      filePath: entityPath(entity.entityType, entity.id, overrideRoot),
      data: entity,
    });
  }
  for (const rel of snapshot.relations || []) {
    assertSafeId(rel.id, 'relationId');
    mutations.push({
      type: 'write',
      filePath: relationPath(rel.id, overrideRoot),
      data: rel,
    });
  }

  runTransactionalMutations(mutations, overrideRoot);
  refreshManifest(overrideRoot, snapshot.approvedArtStyleId ?? undefined);
  return {
    importedEntities: snapshot.entities.length,
    importedRelations: (snapshot.relations || []).length,
  };
}

export function listExports(overrideRoot?: string): { filename: string; sizeBytes: number; updatedAt: string }[] {
  ensureTempLayout(overrideRoot);
  const exportsDir = resolveTempPath(['exports'], overrideRoot);
  if (!fs.existsSync(exportsDir)) return [];
  return fs
    .readdirSync(exportsDir)
    .filter((name) => !name.startsWith('.'))
    .map((filename) => {
      const stat = fs.statSync(path.join(exportsDir, filename));
      return { filename, sizeBytes: stat.size, updatedAt: stat.mtime.toISOString() };
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
