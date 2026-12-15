import type {
  BidirectionalIndex,
  EntityRecord,
  IdeaRecord,
  RelationRecord,
  UnlockTimelineEntry,
  ValidationIssue,
  ValidationReport,
} from '@/lib/types';

export function buildBidirectionalIndex(relations: RelationRecord[]): BidirectionalIndex {
  const outbound: Record<string, RelationRecord[]> = {};
  const inbound: Record<string, RelationRecord[]> = {};

  for (const rel of relations) {
    if (rel.status === 'archived') continue;
    if (!outbound[rel.fromId]) outbound[rel.fromId] = [];
    if (!inbound[rel.toId]) inbound[rel.toId] = [];
    outbound[rel.fromId].push(rel);
    inbound[rel.toId].push(rel);
  }

  return { outbound, inbound };
}

export function validateWorkspaceGraph(
  entities: EntityRecord[],
  relations: RelationRecord[],
  ideas: IdeaRecord[] = [],
): ValidationReport {
  const issues: ValidationIssue[] = [];
  const activeEntities = entities.filter((e) => e.status !== 'archived');
  const activeRelations = relations.filter((r) => r.status !== 'archived');

  // 1. Duplicate ID check across entities and ideas
  const seenIds = new Map<string, string>();
  for (const entity of entities) {
    if (seenIds.has(entity.id)) {
      issues.push({
        id: `VAL-DUP-${entity.id}`,
        severity: 'error',
        code: 'DUPLICATE_ID',
        entityId: entity.id,
        fieldPath: 'id',
        message: `Duplicate record ID "${entity.id}" detected (conflicts with ${seenIds.get(entity.id)}).`,
        relatedIds: [entity.id],
      });
    } else {
      seenIds.set(entity.id, `entity:${entity.entityType}`);
    }
  }
  for (const idea of ideas) {
    if (seenIds.has(idea.id)) {
      issues.push({
        id: `VAL-DUP-${idea.id}`,
        severity: 'error',
        code: 'DUPLICATE_ID',
        entityId: idea.id,
        fieldPath: 'id',
        message: `Duplicate record ID "${idea.id}" shared between idea and ${seenIds.get(idea.id)}.`,
        relatedIds: [idea.id],
      });
    } else {
      seenIds.set(idea.id, 'idea');
    }
  }

  const entityMap = new Map<string, EntityRecord>();
  for (const e of activeEntities) {
    entityMap.set(e.id, e);
  }
  const allRecordIds = new Set<string>([
    ...activeEntities.map((e) => e.id),
    ...ideas.filter((i) => i.status !== 'archived').map((i) => i.id),
  ]);

  // 2. Required field checks for gameplay-critical entity types
  for (const entity of activeEntities) {
    if (!entity.name.trim()) {
      issues.push({
        id: `VAL-REQ-NAME-${entity.id}`,
        severity: 'error',
        code: 'MISSING_REQUIRED_FIELD',
        entityId: entity.id,
        fieldPath: 'name',
        message: `Entity "${entity.id}" is missing a display name.`,
        relatedIds: [entity.id],
      });
    }
    if (!entity.summary.trim()) {
      issues.push({
        id: `VAL-REQ-SUM-${entity.id}`,
        severity: 'warning',
        code: 'MISSING_REQUIRED_FIELD',
        entityId: entity.id,
        fieldPath: 'summary',
        message: `Entity "${entity.id}" is missing a summary.`,
        relatedIds: [entity.id],
      });
    }
    if (entity.entityType === 'tower') {
      if (entity.attributes.cost === undefined || Number(entity.attributes.cost) <= 0) {
        issues.push({
          id: `VAL-REQ-COST-${entity.id}`,
          severity: 'error',
          code: 'MISSING_REQUIRED_FIELD',
          entityId: entity.id,
          fieldPath: 'attributes.cost',
          message: `Tower "${entity.name}" (${entity.id}) requires a positive numeric build cost.`,
          relatedIds: [entity.id],
        });
      }
      if (entity.attributes.range === undefined || Number(entity.attributes.range) <= 0) {
        issues.push({
          id: `VAL-REQ-RANGE-${entity.id}`,
          severity: 'warning',
          code: 'MISSING_REQUIRED_FIELD',
          entityId: entity.id,
          fieldPath: 'attributes.range',
          message: `Tower "${entity.name}" (${entity.id}) should define a numeric range.`,
          relatedIds: [entity.id],
        });
      }
    }
    if (entity.entityType === 'enemy') {
      if (entity.attributes.health === undefined || Number(entity.attributes.health) <= 0) {
        issues.push({
          id: `VAL-REQ-HP-${entity.id}`,
          severity: 'error',
          code: 'MISSING_REQUIRED_FIELD',
          entityId: entity.id,
          fieldPath: 'attributes.health',
          message: `Enemy "${entity.name}" (${entity.id}) requires positive numeric health.`,
          relatedIds: [entity.id],
        });
      }
    }
  }

  // 3. Dangling references
  const relIndex = buildBidirectionalIndex(activeRelations);
  for (const rel of activeRelations) {
    if (!allRecordIds.has(rel.fromId)) {
      issues.push({
        id: `VAL-DANG-FROM-${rel.id}`,
        severity: 'error',
        code: 'DANGLING_REFERENCE',
        entityId: rel.id,
        fieldPath: 'fromId',
        message: `Relation "${rel.id}" (${rel.relationType}) points from missing or archived ID "${rel.fromId}".`,
        relatedIds: [rel.fromId, rel.toId],
      });
    }
    if (!allRecordIds.has(rel.toId)) {
      issues.push({
        id: `VAL-DANG-TO-${rel.id}`,
        severity: 'error',
        code: 'DANGLING_REFERENCE',
        entityId: rel.id,
        fieldPath: 'toId',
        message: `Relation "${rel.id}" (${rel.relationType}) points to missing or archived ID "${rel.toId}".`,
        relatedIds: [rel.fromId, rel.toId],
      });
    }
  }

  // 4. Prerequisite cycle detection (DFS 3-color on `requires` edges)
  const reqAdj = new Map<string, string[]>();
  for (const rel of activeRelations) {
    if (rel.relationType === 'requires') {
      if (!reqAdj.has(rel.fromId)) reqAdj.set(rel.fromId, []);
      reqAdj.get(rel.fromId)!.push(rel.toId);
    }
  }

  const color = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const stack: string[] = [];
  const reportedCycles = new Set<string>();

  function dfs(nodeId: string) {
    color.set(nodeId, 1);
    stack.push(nodeId);
    const neighbors = reqAdj.get(nodeId) || [];
    for (const next of neighbors) {
      const c = color.get(next) || 0;
      if (c === 1) {
        const cycleStart = stack.indexOf(next);
        const cyclePath = [...stack.slice(cycleStart), next];
        const canonicalKey = [...new Set(cyclePath)].sort().join('|');
        if (!reportedCycles.has(canonicalKey)) {
          reportedCycles.add(canonicalKey);
          issues.push({
            id: `VAL-CYC-${canonicalKey}`,
            severity: 'error',
            code: 'PREREQUISITE_CYCLE',
            entityId: next,
            fieldPath: 'relations.requires',
            message: `Circular prerequisite detected: ${cyclePath.join(' -> ')}.`,
            relatedIds: cyclePath,
          });
        }
      } else if (c === 0) {
        dfs(next);
      }
    }
    stack.pop();
    color.set(nodeId, 2);
  }

  for (const nodeId of reqAdj.keys()) {
    if ((color.get(nodeId) || 0) === 0) {
      dfs(nodeId);
    }
  }

  // 5. Campaign reachability & unlock timeline
  const campaignNodes = activeEntities
    .filter((e) => e.entityType === 'camp' || e.entityType === 'level' || e.entityType === 'mission')
    .sort((a, b) => (a.campaignOrder ?? 999) - (b.campaignOrder ?? 999));

  const campaignIds = new Set(campaignNodes.map((n) => n.id));
  // Build forward progression graph:
  // If A `contains` B => A -> B
  // If B `requires` A (and both are campaign nodes) => A -> B
  const progressionAdj = new Map<string, Set<string>>();
  const incomingPrereqs = new Map<string, Set<string>>();
  for (const id of campaignIds) {
    progressionAdj.set(id, new Set());
    incomingPrereqs.set(id, new Set());
  }

  for (const rel of activeRelations) {
    if (rel.relationType === 'contains' && campaignIds.has(rel.fromId) && campaignIds.has(rel.toId)) {
      progressionAdj.get(rel.fromId)!.add(rel.toId);
      incomingPrereqs.get(rel.toId)!.add(rel.fromId);
    }
    if (rel.relationType === 'requires' && campaignIds.has(rel.fromId) && campaignIds.has(rel.toId)) {
      // fromId requires toId => toId leads to fromId
      progressionAdj.get(rel.toId)!.add(rel.fromId);
      incomingPrereqs.get(rel.fromId)!.add(rel.toId);
    }
  }

  // Start nodes: campaign nodes with lowest campaignOrder (or no incoming campaign prereqs at order <= 1)
  const roots = campaignNodes.filter(
    (n) => (incomingPrereqs.get(n.id)?.size ?? 0) === 0 && (n.campaignOrder ?? 999) <= 2,
  );
  const startSet = roots.length > 0 ? roots : campaignNodes.slice(0, 1);

  const reachable = new Set<string>();
  const queue = startSet.map((n) => n.id);
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (reachable.has(curr)) continue;
    reachable.add(curr);
    for (const nxt of progressionAdj.get(curr) || []) {
      if (!reachable.has(nxt)) queue.push(nxt);
    }
  }

  const unreachableCampaignIds: string[] = [];
  for (const node of campaignNodes) {
    if (!reachable.has(node.id)) {
      unreachableCampaignIds.push(node.id);
      issues.push({
        id: `VAL-UNREACH-${node.id}`,
        severity: 'warning',
        code: 'UNREACHABLE_NODE',
        entityId: node.id,
        fieldPath: 'relations',
        message: `Campaign node "${node.name}" (${node.id}) is not reachable from the starting camp via contains/requires links.`,
        relatedIds: [node.id],
      });
    }
  }

  // 6. Compute earliest unlock order for unlockable entities (tower, weapon, skill, companion, vehicle)
  const unlockOrderMap = new Map<string, { order: number; sourceId: string }>();
  const unlockTimeline: UnlockTimelineEntry[] = [];

  for (const node of campaignNodes) {
    const order = node.campaignOrder ?? 999;
    const unlockedItems: UnlockTimelineEntry['unlockedItems'] = [];

    // Direct unlocks: node --unlocks--> item
    const outRels = relIndex.outbound[node.id] || [];
    for (const rel of outRels) {
      if (rel.relationType === 'unlocks') {
        const target = entityMap.get(rel.toId);
        if (target) {
          unlockedItems.push({ id: target.id, name: target.name, entityType: target.entityType });
          const existing = unlockOrderMap.get(target.id);
          if (!existing || order < existing.order) {
            unlockOrderMap.set(target.id, { order, sourceId: node.id });
          }
        }
      }
      // Via reward: node --grants--> reward --unlocks--> item
      if (rel.relationType === 'grants') {
        const rewardRels = relIndex.outbound[rel.toId] || [];
        for (const rRel of rewardRels) {
          if (rRel.relationType === 'unlocks') {
            const target = entityMap.get(rRel.toId);
            if (target) {
              unlockedItems.push({
                id: target.id,
                name: target.name,
                entityType: target.entityType,
                viaRewardId: rel.toId,
              });
              const existing = unlockOrderMap.get(target.id);
              if (!existing || order < existing.order) {
                unlockOrderMap.set(target.id, { order, sourceId: node.id });
              }
            }
          }
        }
      }
    }

    if (unlockedItems.length > 0) {
      unlockTimeline.push({
        order,
        sourceId: node.id,
        sourceName: node.name,
        sourceType: node.entityType,
        mandatory: node.mandatory ?? true,
        unlockedItems,
      });
    }
  }

  // 7. Detect unlocks occurring AFTER their required use
  for (const rel of activeRelations) {
    if (rel.relationType !== 'requires') continue;
    const consumer = entityMap.get(rel.fromId);
    const needed = entityMap.get(rel.toId);
    if (!consumer || !needed) continue;
    if (consumer.campaignOrder !== undefined) {
      const unlockInfo = unlockOrderMap.get(needed.id);
      if (unlockInfo && unlockInfo.order > consumer.campaignOrder) {
        issues.push({
          id: `VAL-UNLOCK-ORDER-${consumer.id}-${needed.id}`,
          severity: 'error',
          code: 'UNLOCK_AFTER_USE',
          entityId: consumer.id,
          fieldPath: 'relations.requires',
          message: `"${consumer.name}" (step ${consumer.campaignOrder}) requires "${needed.name}", which is not unlocked until step ${unlockInfo.order} (via ${unlockInfo.sourceId}).`,
          relatedIds: [consumer.id, needed.id, unlockInfo.sourceId],
        });
      }
    }
  }

  // 8. Orphan entity warning (no inbound or outbound links)
  for (const entity of activeEntities) {
    const outCount = (relIndex.outbound[entity.id] || []).length;
    const inCount = (relIndex.inbound[entity.id] || []).length;
    if (outCount === 0 && inCount === 0) {
      issues.push({
        id: `VAL-ORPHAN-${entity.id}`,
        severity: 'warning',
        code: 'ORPHAN_ENTITY',
        entityId: entity.id,
        fieldPath: 'relations',
        message: `"${entity.name}" (${entity.id}) has no linked relationships in the planning graph.`,
        relatedIds: [entity.id],
      });
    }
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  return {
    valid: errorCount === 0,
    checkedAt: new Date().toISOString(),
    errorCount,
    warningCount,
    issues,
    reachableCampaignIds: Array.from(reachable),
    unreachableCampaignIds,
    unlockTimeline: unlockTimeline.sort((a, b) => a.order - b.order),
  };
}
