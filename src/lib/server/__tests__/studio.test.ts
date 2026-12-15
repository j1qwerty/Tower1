import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  resolveTempPath,
  resolveBaselineDocPath,
  validateImageUpload,
  PathSecurityError,
  MAX_IMAGE_BYTES,
} from '../paths';
import {
  ConflictError,
  DependencyError,
  recoverPendingTransactions,
  runTransactionalMutations,
} from '../fs-store';
import {
  archiveOrDeleteEntity,
  createArtJob,
  createDocProposal,
  createEntity,
  createIdea,
  createRelation,
  ensureSeeded,
  exportApprovedSnapshot,
  exportDocPatch,
  getWorkspaceSnapshot,
  importArtVariant,
  importSnapshotRoundTrip,
  importSuggestionsBatch,
  reviewArtVariant,
  reviewIdea,
  updateEntity,
  updateIdea,
} from '../studio-service';
import { validateWorkspaceGraph } from '../validation';

function makeTempWorkspace(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tower1-studio-test-'));
  fs.mkdirSync(path.join(dir, 'docs', 'game'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'prompt.md'), '# Original prompt\nVerbatim user text.\n');
  fs.writeFileSync(path.join(dir, 'docs', 'game', 'game_towers.md'), '# Towers\n## Required tower fields\nCost and range.\n');
  return dir;
}

test('STU-01: Idea persists on disk across fresh workspace reads', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);
  const created = createIdea(
    {
      title: 'Thermal Vent Barricade',
      category: 'tower',
      summary: 'Barricade that vents hot steam when damaged.',
    },
    root,
  );
  assert.equal(created.revision, 1);

  // Fresh read directly from disk (no memory cache)
  const snap = getWorkspaceSnapshot(root);
  const found = snap.ideas.find((i) => i.id === created.id);
  assert.ok(found);
  assert.equal(found.title, 'Thermal Vent Barricade');
  assert.equal(found.summary, 'Barricade that vents hot steam when damaged.');
});

test('STU-02 & STU-03: Batch suggestion import, independent reviews, comments, promotion, and undo', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);

  const imported = importSuggestionsBatch(
    [
      {
        title: 'Magnetic Crab Disrupter',
        category: 'tower',
        summary: 'Short-circuits rogue robots in a narrow arc.',
        author: 'agent:claude',
        subProposals: [
          { id: 'SP-1', title: 'EMP pulse', detail: 'Stuns bots for 1.5s', status: 'pending' },
        ],
      },
      {
        title: 'Infinite Free Scrap Glitch',
        category: 'reward',
        summary: 'Bad economy idea for rejection test.',
        author: 'agent:claude',
      },
    ],
    root,
  );
  assert.equal(imported.length, 2);

  // Request changes preserves revision & adds comment
  const req = reviewIdea(
    imported[0].id,
    1,
    'request_changes',
    { comment: 'Clamp stun duration to 1.0s on bosses.' },
    root,
  );
  assert.equal(req.idea.status, 'revision_requested');
  assert.equal(req.idea.revision, 2);
  assert.ok(req.createdComment);

  // Reject second suggestion independently
  const rej = reviewIdea(imported[1].id, 1, 'reject', { comment: 'Breaks economy balance.' }, root);
  assert.equal(rej.idea.status, 'rejected');

  // Promote first suggestion to linked entity
  const prom = reviewIdea(imported[0].id, 2, 'promote_to_entity', { targetEntityType: 'tower' }, root);
  assert.equal(prom.idea.status, 'promoted');
  assert.ok(prom.createdEntity);
  assert.equal(prom.createdEntity.entityType, 'tower');

  // Undo last review restores revision_requested state without erasing review history
  const undone = reviewIdea(imported[0].id, prom.idea.revision, 'undo_last_review', {}, root);
  assert.equal(undone.idea.status, 'revision_requested');
});

test('STU-04 & STU-05: Bidirectional links, prerequisite cycles, dangling IDs, and unlock-after-use detection', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);

  const camp = createEntity({ id: 'CAMP-A', entityType: 'camp', name: 'Camp A', summary: 'Start', campaignOrder: 1, status: 'accepted' }, root);
  const msnEarly = createEntity({ id: 'MSN-EARLY', entityType: 'mission', name: 'Early Mission', summary: 'Step 2', campaignOrder: 2, status: 'accepted' }, root);
  const msnLate = createEntity({ id: 'MSN-LATE', entityType: 'mission', name: 'Late Mission', summary: 'Step 5', campaignOrder: 5, status: 'accepted' }, root);
  const tower = createEntity({ id: 'TWR-X', entityType: 'tower', name: 'Laser Spoon', summary: 'Late unlock', attributes: { cost: 100, range: 5 }, status: 'accepted' }, root);

  createRelation({ fromId: camp.id, toId: msnEarly.id, relationType: 'contains' }, root);
  // Early mission requires TWR-X, but TWR-X is unlocked by Late mission (step 5 > step 2)!
  createRelation({ fromId: msnEarly.id, toId: tower.id, relationType: 'requires' }, root);
  createRelation({ fromId: msnLate.id, toId: tower.id, relationType: 'unlocks' }, root);

  // Cycle: SKL-1 -> SKL-2 -> SKL-1
  const s1 = createEntity({ id: 'SKL-1', entityType: 'skill', name: 'Skill 1', summary: 'A', status: 'accepted' }, root);
  const s2 = createEntity({ id: 'SKL-2', entityType: 'skill', name: 'Skill 2', summary: 'B', status: 'accepted' }, root);
  createRelation({ fromId: s1.id, toId: s2.id, relationType: 'requires' }, root);
  createRelation({ fromId: s2.id, toId: s1.id, relationType: 'requires' }, root);

  // Dangling relation
  createRelation({ fromId: msnEarly.id, toId: 'MISSING-999', relationType: 'references' }, root);

  const snap = getWorkspaceSnapshot(root);
  // Bidirectional lookup
  assert.ok(snap.relationIndex.outbound[camp.id].some((r) => r.toId === msnEarly.id));
  assert.ok(snap.relationIndex.inbound[tower.id].some((r) => r.fromId === msnLate.id));

  const codes = new Set(snap.validation.issues.map((i) => i.code));
  assert.ok(codes.has('PREREQUISITE_CYCLE'), 'Should detect prerequisite cycle');
  assert.ok(codes.has('DANGLING_REFERENCE'), 'Should detect dangling ID');
  assert.ok(codes.has('UNLOCK_AFTER_USE'), 'Should detect unlock occurring after required use');
});

test('STU-06: Archive/delete warns on referenced record and resolves cleanly when explicitly confirmed', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);

  const a = createEntity({ id: 'TWR-REF', entityType: 'tower', name: 'Ref Tower', summary: 'S', attributes: { cost: 50, range: 3 } }, root);
  const b = createEntity({ id: 'ENM-REF', entityType: 'enemy', name: 'Ref Enemy', summary: 'S', attributes: { health: 50 } }, root);
  createRelation({ fromId: a.id, toId: b.id, relationType: 'counters' }, root);

  assert.throws(() => archiveOrDeleteEntity(a.id, 1, 'archive', false, root), DependencyError);

  const res = archiveOrDeleteEntity(a.id, 1, 'archive', true, root);
  assert.equal(res.resolvedRelationIds.length, 1);
  const snap = getWorkspaceSnapshot(root);
  assert.equal(snap.entities.find((e) => e.id === a.id)?.status, 'archived');
});

test('STU-07, STU-08, STU-09: Art job export, variant import, selection, and regeneration preserve prior variants', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);

  const twr = createEntity({ id: 'TWR-FAN', entityType: 'tower', name: 'Sentient Fan', summary: 'Gusts enemies', attributes: { cost: 60, range: 3 } }, root);
  const { job, exportPayload } = createArtJob(
    { title: 'Fan Concept Batch', entityIds: [twr.id], prompt: 'Brass oscillating desk fan on tripod' },
    root,
  );
  assert.equal(exportPayload.jobId, job.id);

  const fakePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
  const v1 = importArtVariant({ entityId: twr.id, jobId: job.id, filename: 'fan_v1.png', mimeType: 'image/png', prompt: 'v1' }, fakePng, root);
  const v2 = importArtVariant({ entityId: twr.id, jobId: job.id, filename: 'fan_v2.png', mimeType: 'image/png', prompt: 'v2' }, fakePng, root);

  reviewArtVariant(v1.id, 1, 'select', 'Great silhouette', root);
  const regen = reviewArtVariant(v2.id, 1, 'regenerate', 'Make blades larger and more readable', root);
  assert.ok(regen.regenerationJob);
  assert.equal(regen.regenerationJob.previousJobId, job.id);

  const snap = getWorkspaceSnapshot(root);
  assert.equal(snap.artVariants.length, 2, 'Prior variants must be preserved');
  assert.equal(snap.entities.find((e) => e.id === twr.id)?.selectedVariantId, v1.id);
});

test('STU-10 & STU-16: Approved-only export excludes drafts/rejected and round-trip import preserves IDs & links', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);

  createEntity({ id: 'TWR-OK', entityType: 'tower', name: 'Accepted Tower', summary: 'OK', status: 'accepted', attributes: { cost: 80, range: 3 } }, root);
  createEntity({ id: 'TWR-DRAFT', entityType: 'tower', name: 'Draft Tower', summary: 'Draft', status: 'draft', attributes: { cost: 80, range: 3 } }, root);
  createEntity({ id: 'ENM-OK', entityType: 'enemy', name: 'Accepted Enemy', summary: 'OK', status: 'accepted', attributes: { health: 90 } }, root);
  createRelation({ fromId: 'TWR-OK', toId: 'ENM-OK', relationType: 'counters' }, root);
  createRelation({ fromId: 'TWR-DRAFT', toId: 'ENM-OK', relationType: 'counters' }, root);

  const { snapshot } = exportApprovedSnapshot(root);
  assert.equal(snapshot.entities.length, 2);
  assert.ok(!snapshot.entities.some((e) => e.id === 'TWR-DRAFT'));
  assert.equal(snapshot.relations.length, 1);
  assert.equal(snapshot.contentHash.length, 64);

  // Import into a brand new empty workspace and verify round-trip fidelity
  const root2 = makeTempWorkspace();
  ensureSeeded(root2, true);
  const imported = importSnapshotRoundTrip(snapshot, root2);
  assert.equal(imported.importedEntities, 2);
  assert.equal(imported.importedRelations, 1);

  const snap2 = getWorkspaceSnapshot(root2);
  assert.ok(snap2.entities.some((e) => e.id === 'TWR-OK'));
  assert.ok(snap2.relations.some((r) => r.fromId === 'TWR-OK' && r.toId === 'ENM-OK'));
});

test('STU-11: Concurrent edits with stale revision throw ConflictError with current server state', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);

  const idea = createIdea({ title: 'Initial Title', category: 'general', summary: 'V1' }, root);
  const updated = updateIdea(idea.id, 1, { title: 'Updated By Agent' }, root);
  assert.equal(updated.revision, 2);

  assert.throws(
    () => updateIdea(idea.id, 1, { title: 'Stale Browser Edit' }, root),
    (err: unknown) => {
      assert.ok(err instanceof ConflictError);
      assert.equal(err.actualRevision, 2);
      assert.equal((err.currentRecord as { title: string }).title, 'Updated By Agent');
      return true;
    },
  );

  const ent = createEntity({ id: 'TWR-CONC', entityType: 'tower', name: 'T1', summary: 'S', attributes: { cost: 50, range: 3 } }, root);
  updateEntity(ent.id, 1, { name: 'T2' }, root);
  assert.throws(() => updateEntity(ent.id, 1, { name: 'Stale' }, root), ConflictError);
});

test('STU-12: Reject path traversal, symlink escape, and invalid/oversized image uploads', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);

  assert.throws(() => resolveTempPath(['..', '..', 'etc', 'passwd'], root), PathSecurityError);
  assert.throws(() => resolveBaselineDocPath('../package.json', root), PathSecurityError);
  assert.throws(() => resolveBaselineDocPath('temp/data/manifest.json', root), PathSecurityError);

  // Symlink escape inside docs/temp pointing outside workspace
  const outsideFile = path.join(os.tmpdir(), `outside-${Date.now()}.json`);
  fs.writeFileSync(outsideFile, '{"secret":true}');
  const symlinkPath = path.join(root, 'docs', 'temp', 'escape-link');
  fs.symlinkSync(outsideFile, symlinkPath);
  assert.throws(() => resolveTempPath(['escape-link'], root), PathSecurityError);
  fs.unlinkSync(outsideFile);

  // Invalid extension & oversized image
  assert.throws(() => validateImageUpload('exploit.svg', 512, 'image/svg+xml'), PathSecurityError);
  assert.throws(() => validateImageUpload('huge.png', MAX_IMAGE_BYTES + 1, 'image/png'), PathSecurityError);
});

test('STU-13: Interrupted multi-file transaction rolls back cleanly with no partial writes', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);

  const p1 = resolveTempPath(['data', 'ideas', 'TXN-A.json'], root);
  const p2 = resolveTempPath(['data', 'ideas', 'TXN-B.json'], root);

  assert.throws(() => {
    runTransactionalMutations(
      [
        { type: 'write', filePath: p1, data: { id: 'TXN-A' } },
        { type: 'write', filePath: p2, data: { id: 'TXN-B' } },
      ],
      root,
      { failAtIndexForTest: 1 },
    );
  });

  assert.equal(fs.existsSync(p1), false, 'First file must be rolled back on second step failure');
  assert.equal(fs.existsSync(p2), false);

  // Also test startup recovery of an uncommitted pending journal
  const p3 = resolveTempPath(['data', 'ideas', 'CRASH-A.json'], root);
  fs.writeFileSync(p3, '{"partial":true}');
  const pendingJournal = resolveTempPath(['history', 'txn-simulated-crash.json'], root);
  fs.writeFileSync(
    pendingJournal,
    JSON.stringify({
      txnId: 'txn-simulated-crash',
      status: 'pending',
      createdAt: new Date().toISOString(),
      backups: [{ filePath: p3, existed: false }],
    }),
  );
  const recovered = recoverPendingTransactions(root);
  assert.equal(recovered, 1);
  assert.equal(fs.existsSync(p3), false, 'Pending crash artifact must be removed on recovery');
});

test('STU-14: Doc proposals export reviewed patch without silently modifying baseline docs', () => {
  const root = makeTempWorkspace();
  ensureSeeded(root, true);

  const baselinePath = path.join(root, 'docs', 'game', 'game_towers.md');
  const before = fs.readFileSync(baselinePath, 'utf8');

  const proposal = createDocProposal(
    {
      docPath: 'game/game_towers.md',
      heading: '## Required tower fields',
      summary: 'Add slow immunity interaction note',
      proposedMarkdown: '- `status_caps`: explicit resistance bounds per boss.',
    },
    root,
  );
  const { markdownPatch, proposalCount } = exportDocPatch([proposal.id], root);
  assert.equal(proposalCount, 1);
  assert.ok(markdownPatch.includes('status_caps'));

  const after = fs.readFileSync(baselinePath, 'utf8');
  assert.equal(before, after, 'Baseline markdown file must remain untouched');
});

test('Pure validation handles empty graph gracefully', () => {
  const report = validateWorkspaceGraph([], [], []);
  assert.equal(report.valid, true);
  assert.equal(report.errorCount, 0);
});
