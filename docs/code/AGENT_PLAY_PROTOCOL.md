# Agent play protocol

Proposed transport-neutral contract. Implement a standalone .NET console CLI/JSON-lines interface first, referencing the independent C# core or an equivalent structured interface; consider HTTP or other transports only if useful. Agents should be able to play without image access or platform-specific GUI automation.

## Session operations
| Operation | Purpose |
|---|---|
| list_scenarios | Enumerate available scenario IDs and difficulty options |
| describe_rules | Explain legal command types, units, visibility and scenario rules |
| create_run | Supply scenario, difficulty, seed, content revision, observation mode |
| observe | Return current state and legal actions or action constraints |
| submit_commands | Schedule a batch of commands with explicit tick and unique IDs |
| advance | Run N ticks or until a decision/terminal event with a maximum budget |
| get_events | Return ordered deltas since cursor, with pagination |
| save / load | Persist or restore a compatible state snapshot |
| get_replay | Export initial state, commands, hashes and outcome |
| get_metrics | Return performance and gameplay measurements |
| attach_viewer | Observe the same session visually when an adapter is available |

## Illustrative request and response
Values are examples, not implemented endpoints.

```json
{"op":"submit_commands","run_id":"run-01","commands":[{"id":"cmd-01","actor":"player-1","tick":1,"type":"build","payload":{"definition_id":"TWR-SHOWER","cell":[4,6]}}]}
```

```json
{"run_id":"run-01","tick":0,"results":[{"id":"cmd-01","status":"scheduled","effective_tick":1}],"event_cursor":0}
```

After advance, an execution event reports success or a typed rejection such as ROUTE_BLOCKED or INSUFFICIENT_RESOURCES. A scheduled acknowledgment is not a guaranteed successful build.

## Candidate gameplay commands
move, aim, fire, stop_fire, reload, equip, use_skill, deploy_tool, interact, build, sell, repair, upgrade, choose_unlock, start_wave, choose_mission, claim_reward if required, retry. Direction/vector or cell arguments have declared units. Continuous actions have explicit begin/end or duration semantics to avoid ambiguity. Commands cannot set arbitrary state. A scenario may restrict a command by phase.

## Observation envelope
Run ID, tick, phase, terminal status; map/terrain and visible path/build constraints (full map once plus deltas); player position/health/loadout; resources; camp objectives and health; wave schedule known to player; visible entities; recent events; legal command constraints; progression options. Include enough coordinates and rules for planning movement/aim without images. Use stable IDs instead of descriptive names as command targets.

## Agent loop
Read rules and observation → choose legal actions → submit → advance to next useful tick or decision event → inspect outcomes → repeat until terminal or budget. Agent may ask for legal cells/range preview as a read-only query. Full-state diagnostics are a separate mode and must be flagged when measuring agent performance.

The runner records policy/model identifier where supplied, content hash, seed, accepted/rejected actions, decision count, elapsed logical ticks, win/loss and reward/objective metrics. Do not conflate an agent timeout with a game defeat. Use fixed baselines for regression.
