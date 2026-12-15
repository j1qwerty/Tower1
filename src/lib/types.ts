export type RecordStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'accepted'
  | 'rejected'
  | 'revision_requested'
  | 'deferred'
  | 'promoted'
  | 'archived';

export type RecordSource = 'user' | 'assistant' | 'import' | 'baseline';

export type EntityCategory =
  | 'camp'
  | 'level'
  | 'mission'
  | 'wave'
  | 'tower'
  | 'weapon'
  | 'enemy'
  | 'skill'
  | 'reward'
  | 'companion'
  | 'vehicle'
  | 'hazard'
  | 'story'
  | 'audio';

export const ENTITY_CATEGORIES: {
  id: EntityCategory;
  label: string;
  shortLabel: string;
  idPrefix: string;
  description: string;
}[] = [
  { id: 'camp', label: 'Camps & Maps', shortLabel: 'Camps', idPrefix: 'CAMP', description: 'Survivor settlements, terrain layouts, and protected objectives.' },
  { id: 'level', label: 'Levels', shortLabel: 'Levels', idPrefix: 'LVL', description: 'Playable camp stages linking maps, waves, and difficulty.' },
  { id: 'mission', label: 'Missions', shortLabel: 'Missions', idPrefix: 'MSN', description: 'Mandatory story missions, optional side jobs, and travel interludes.' },
  { id: 'wave', label: 'Waves', shortLabel: 'Waves', idPrefix: 'WAV', description: 'Spawn schedules, enemy groups, and wave completion rewards.' },
  { id: 'tower', label: 'Towers & Barricades', shortLabel: 'Towers', idPrefix: 'TWR', description: 'Absurd defensive turrets, path-shaping barricades, and support units.' },
  { id: 'weapon', label: 'Weapons & Tools', shortLabel: 'Weapons', idPrefix: 'WPN', description: 'Personal firearms, snipers, explosives, and tactical field gadgets.' },
  { id: 'enemy', label: 'Enemies & Bosses', shortLabel: 'Enemies', idPrefix: 'ENM', description: 'Mutated insects, rogue robots, dream creatures, and phased bosses.' },
  { id: 'skill', label: 'Skills & Upgrades', shortLabel: 'Skills', idPrefix: 'SKL', description: 'Branching skill tree nodes, specializations, and exclusive perks.' },
  { id: 'reward', label: 'Rewards & Unlocks', shortLabel: 'Rewards', idPrefix: 'RWD', description: 'Wave payouts, special mission items, and unlock permissions.' },
  { id: 'companion', label: 'Companions & Drones', shortLabel: 'Companions', idPrefix: 'CMP', description: 'Lizard drones, scouts, and defensive helper creatures.' },
  { id: 'vehicle', label: 'Vehicles & Transport', shortLabel: 'Vehicles', idPrefix: 'VEH', description: 'Flying trains, riverboats, and inter-camp transit craft.' },
  { id: 'hazard', label: 'Environmental Hazards', shortLabel: 'Hazards', idPrefix: 'HZD', description: 'Data-driven storms, airlock leaks, snowdrifts, and terrain shifts.' },
  { id: 'story', label: 'Story & Cinematics', shortLabel: 'Story', idPrefix: 'STR', description: 'Narrative beats, faction lore, survivor characters, and cutscenes.' },
  { id: 'audio', label: 'Music & Sound', shortLabel: 'Audio', idPrefix: 'AUD', description: 'Adaptive wave cues, ambient settlement themes, and combat SFX.' },
];

export type RelationType =
  | 'contains'
  | 'requires'
  | 'grants'
  | 'unlocks'
  | 'counters'
  | 'enhances'
  | 'spawns'
  | 'references';

export const RELATION_TYPES: {
  id: RelationType;
  label: string;
  reverseLabel: string;
  description: string;
}[] = [
  { id: 'contains', label: 'Contains', reverseLabel: 'Contained in', description: 'Structural ownership (Camp -> Level -> Wave/Mission).' },
  { id: 'requires', label: 'Requires', reverseLabel: 'Required by', description: 'Hard prerequisite or unlock dependency.' },
  { id: 'grants', label: 'Grants', reverseLabel: 'Granted by', description: 'Mission or wave awards a reward record.' },
  { id: 'unlocks', label: 'Unlocks', reverseLabel: 'Unlocked by', description: 'Reward or mission unlocks a tower, weapon, skill, or companion.' },
  { id: 'counters', label: 'Counters', reverseLabel: 'Countered by', description: 'Tactical advantage against a specific enemy or hazard.' },
  { id: 'enhances', label: 'Enhances', reverseLabel: 'Enhanced by', description: 'Skill or upgrade modifies a tower, weapon, or companion.' },
  { id: 'spawns', label: 'Spawns', reverseLabel: 'Spawned in', description: 'Wave spawns an enemy or boss definition.' },
  { id: 'references', label: 'References', reverseLabel: 'Referenced by', description: 'Cross-reference between narrative, art, audio, or ideas.' },
];

export interface RecordEnvelope {
  id: string;
  schemaVersion: string;
  revision: number;
  author: string;
  source: RecordSource;
  createdAt: string;
  updatedAt: string;
  status: RecordStatus;
}

export interface SubProposal {
  id: string;
  title: string;
  detail: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface IdeaRecord extends RecordEnvelope {
  kind: 'idea';
  title: string;
  category: EntityCategory | 'general';
  summary: string;
  description: string;
  gameplayPurpose: string;
  advantages: string[];
  disadvantages: string[];
  alternatives: string[];
  complexity: 'low' | 'medium' | 'high';
  playabilityImpact: 'low' | 'medium' | 'high';
  needsVisualExploration: boolean;
  needsFurtherExploration: boolean;
  visualBrief: string;
  linkedEntityIds: string[];
  subProposals: SubProposal[];
  rejectionReason?: string;
  promotedEntityId?: string;
}

export interface EntityRecord extends RecordEnvelope {
  kind: 'entity';
  entityType: EntityCategory;
  name: string;
  summary: string;
  description: string;
  tags: string[];
  attributes: Record<string, string | number | boolean>;
  campaignOrder?: number;
  mandatory?: boolean;
  tier?: number;
  branch?: string;
  exclusiveGroup?: string;
  needsConceptArt: boolean;
  visualBrief: string;
  selectedVariantId?: string;
}

export interface RelationRecord extends RecordEnvelope {
  kind: 'relation';
  fromId: string;
  toId: string;
  relationType: RelationType;
  note?: string;
}

export interface CommentRecord {
  id: string;
  schemaVersion: string;
  targetId: string;
  targetKind: 'idea' | 'entity' | 'art_variant' | 'art_style' | 'doc';
  author: string;
  body: string;
  actionType: 'comment' | 'request_changes' | 'reject' | 'approve' | 'regenerate';
  createdAt: string;
}

export interface ReviewRecord {
  id: string;
  schemaVersion: string;
  targetId: string;
  targetKind: 'idea' | 'entity' | 'art_variant' | 'art_style';
  actor: string;
  decision: string;
  previousStatus: string;
  nextStatus: string;
  previousRevision: number;
  nextRevision: number;
  comment?: string;
  createdAt: string;
  snapshotBefore?: Record<string, unknown>;
}

export interface ArtJobRecord extends RecordEnvelope {
  kind: 'art_job';
  title: string;
  entityIds: string[];
  entityRevisions: Record<string, number>;
  artStyleId?: string;
  prompt: string;
  constraints: string;
  requestedVariants: number;
  comments: string;
  previousJobId?: string;
  jobState: 'queued' | 'exported' | 'completed' | 'regenerated';
}

export interface ArtVariantRecord extends RecordEnvelope {
  kind: 'art_variant';
  entityId: string;
  jobId: string;
  artStyleId?: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  prompt: string;
  provenance: string;
  reviewStatus: 'pending' | 'approved' | 'rejected' | 'needs_regeneration';
  isSelected: boolean;
  notes: string;
}

export interface ArtStyleRecord extends RecordEnvelope {
  kind: 'art_style';
  name: string;
  summary: string;
  description: string;
  vramEstimate: string;
  performanceNotes: string;
  geometryBudget: string;
  lightingApproach: string;
  pros: string[];
  cons: string[];
  productionEffort: 'low' | 'medium' | 'high';
  readabilityRating: 'low' | 'medium' | 'high';
  styleState: 'candidate' | 'shortlisted' | 'approved' | 'rejected';
  sampleVariantIds: string[];
  masterPromptTemplate: string;
  combinedFromIds: string[];
}

export interface DocProposalRecord extends RecordEnvelope {
  kind: 'doc_proposal';
  docPath: string;
  heading: string;
  summary: string;
  proposedMarkdown: string;
  rationale: string;
}

export interface StudioManifest {
  schemaVersion: string;
  studioVersion: string;
  relationshipAuthority: 'canonical_relations';
  updatedAt: string;
  vramTargetNote: string;
  approvedArtStyleId: string | null;
  counts: {
    ideas: number;
    entities: number;
    relations: number;
    comments: number;
    reviews: number;
    artJobs: number;
    artVariants: number;
    artStyles: number;
    docProposals: number;
  };
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  code:
    | 'DUPLICATE_ID'
    | 'DANGLING_REFERENCE'
    | 'PREREQUISITE_CYCLE'
    | 'UNLOCK_AFTER_USE'
    | 'UNREACHABLE_NODE'
    | 'MISSING_REQUIRED_FIELD'
    | 'ORPHAN_ENTITY';
  entityId: string;
  fieldPath: string;
  message: string;
  relatedIds: string[];
}

export interface UnlockTimelineEntry {
  order: number;
  sourceId: string;
  sourceName: string;
  sourceType: EntityCategory;
  mandatory: boolean;
  unlockedItems: {
    id: string;
    name: string;
    entityType: EntityCategory;
    viaRewardId?: string;
  }[];
}

export interface ValidationReport {
  valid: boolean;
  checkedAt: string;
  errorCount: number;
  warningCount: number;
  issues: ValidationIssue[];
  reachableCampaignIds: string[];
  unreachableCampaignIds: string[];
  unlockTimeline: UnlockTimelineEntry[];
}

export interface BidirectionalIndex {
  outbound: Record<string, RelationRecord[]>;
  inbound: Record<string, RelationRecord[]>;
}

export interface WorkspaceSnapshot {
  manifest: StudioManifest;
  ideas: IdeaRecord[];
  entities: EntityRecord[];
  relations: RelationRecord[];
  comments: CommentRecord[];
  reviews: ReviewRecord[];
  artJobs: ArtJobRecord[];
  artVariants: ArtVariantRecord[];
  artStyles: ArtStyleRecord[];
  docProposals: DocProposalRecord[];
  validation: ValidationReport;
  relationIndex: BidirectionalIndex;
}

export interface ExportedContentSnapshot {
  schemaVersion: string;
  exportedAt: string;
  contentHash: string;
  approvedArtStyleId: string | null;
  sourceManifest: {
    entityId: string;
    entityType: EntityCategory;
    revision: number;
    status: RecordStatus;
  }[];
  entities: EntityRecord[];
  relations: RelationRecord[];
  approvedArtVariants: ArtVariantRecord[];
  validationSummary: {
    valid: boolean;
    errorCount: number;
    warningCount: number;
  };
}
