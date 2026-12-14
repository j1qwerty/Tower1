# Content data model

Use a versioned, machine-readable format for approved gameplay definitions. JSON is a proposed interoperable starting format; final storage and schema tooling are open. Markdown explains decisions but does not serve as an implicit runtime parser.

## Entity types
| Entity | Required relationships / fields |
|---|---|
| Campaign | start node, chapter IDs, mission/level graph, terminal nodes |
| Chapter | narrative beat IDs, levels, ordering |
| Camp | map IDs, protected objectives, mission IDs |
| Map | cells/regions, spawns, goals, links, terrain, hazards, build zones |
| Level | map, mission/camp, waves/objectives, difficulty, entry/exit |
| Mission | mandatory flag, prerequisites, objectives, rewards, transitions |
| Wave set / wave | spawn schedules, enemy definitions, completion rules |
| Enemy | navigation, stats, attacks, abilities, spawn/reward policy |
| Tower / barricade | cost, footprint, blocking, attack/support, upgrade IDs |
| Weapon / tool | attacks, charges, equip constraints, unlock |
| Skill / upgrade | prerequisites, cost, effects, exclusive groups, rank |
| Reward / item | grant scope, effect, source, eligibility |
| Objective / hazard | typed rule, parameters, success/failure and event links |
| Cinematic | trigger, story flags, skip behavior, presentation refs |
| Sound / visual | asset or placeholder metadata, source and cue IDs |

Stable IDs are independent of display names. Entity revision, schema version, status and author belong in metadata; content hash identifies the complete exported snapshot.

## Validation
Check uniqueness, required fields, field ranges, units, valid effect/command types, foreign keys, prerequisite cycles, campaign reachability, at least one baseline route per required spawn, wave completion semantics, reward idempotency scope and unlock ordering. Reject unknown gameplay fields or explicitly support versioned extensions. Errors point to entity ID and field path. No silent defaults for balance-critical fields.

## Example (illustrative)
```json
{"id":"WAVE-INTRO-01","spawn_groups":[{"tick":20,"spawn_id":"SPAWN-A","enemy_id":"ENM-SWARM","count":5,"interval_ticks":10}],"completion":"all_required_hostiles_resolved","reward_ids":["RWD-INTRO-01"]}
```

## Export boundary
Studio records can include drafts, comments, image jobs and review history. Only approved records and validated dependencies enter an immutable gameplay package. Keep a manifest of source IDs/revisions, schema version and content hash. A running simulation keeps its snapshot even if planning files change. Save/replay references the exact package. See [studio](NEXTJS_PLANNING_STUDIO.md).
