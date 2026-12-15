# Headless simulation engine

## Purpose and acceptance
An agent must be able to play a full scenario without a screen, using the same legal actions, state transitions and outcome rules as a human player. Visual mode attaches a renderer to that same simulation. A replay of the same accepted commands, initial state, seed and content revision must produce equivalent gameplay events and final state hashes with rendering on or off.

The user selected an independent C# simulation on 15 December 2026. This is a technical specification, not an implementation. Use a pure managed C# library that builds and tests without Unity installed. A standalone .NET console host with JSON Lines is the initial proposed transport; Unity 2D and 3D reference the same core through adapters. The exact runtime/package versions require compatibility verification. See [Unity and C# stack](UNITY_CSHARP_STACK.md).

## Runtime modes
- Interactive visual: real-time input maps into scheduled commands; renderer draws snapshots/interpolated positions.
- Interactive headless: agent submits commands and advances a chosen number of ticks or until a decision event.
- Visual spectator: display a live headless session or recorded replay without granting spectator control.
- Batch simulation: many seeded runs, bounded tick/action budgets and metrics; no graphics or audio.
- Step/debug: pause, single-tick, inspect diagnostics, replay; cheats are explicit, labeled and excluded from parity/balance results.

## Authoritative state
Session ID, schema/content hash, tick, seed and RNG state, phase, map graph and topology revision, player state, entities (stable IDs, positions, health, cooldowns, abilities/statuses), wave scheduler and pending spawns, projectiles/effects, camp/objective state, resources and reward ledger, campaign progress/loadout/unlocks, pending commands, deterministic ID counters. Visual-only particles/audio/animation are not authoritative.

## Logical clock and processing
Proposed fixed tick rate: 20 Hz (50 ms), configurable in content/engine config before a run. Use integer/fixed-point quantities where practical, seeded RNG and stable ordering. No wall-clock, frame rate, unseeded random calls or unordered collection traversal may affect gameplay. A renderer interpolates between snapshots without modifying them.

Proposed tick ordering:
1. Apply scheduled commands sorted by tick and stable sequence; validate against current state.
2. Apply due scripted events/spawns, update topology and invalidate stale paths.
3. Advance movement/path following and AI decisions in stable entity order.
4. Resolve targeting, weapon and tower attacks, projectiles and status effects in documented order.
5. Apply damage, destruction, deaths, resource transactions and topology changes.
6. Update objectives, wave resolution, progression and reward claims (proposed fail-before-win tie).
7. Emit ordered events, update tick/state hash, publish observation/snapshot.

Implementation must specify edge cases: command vs destruction on the same tick, status expiration, cooldown availability, simultaneous damage, path recompute timing and wave completion with summons. Freeze the actual order before parity testing.

## Navigation
Represent the initial map as a graph of cells and weighted links per movement class. Candidate algorithms: A* for individual paths, reverse distance fields for many shared goals. Use deterministic tie breaks. A build preview and authoritative placement check evaluate affected required routes. Invalid placement is atomic: no cost, no entity, no topology revision. Dynamic obstacles and destruction invalidate affected paths. Siege/flight paths use separate explicit policies, not a fallback that silently breaks rules.

## Command execution
Each command has run ID, unique command ID, actor ID, requested tick, type and typed payload. Reject wrong phase, stale tick, invalid target, insufficient resources, cooldown, unavailable equipment, unauthorized debug commands or malformed payload. Return accepted/rejected with reason and effective tick. Define retry/idempotency: duplicate command ID returns original result and does not reapply effects. Transport acknowledgment is distinct from simulation execution.

## Events and observations
Emit typed ordered events for phase changes, spawn, movement/hazard transitions (sample or aggregate high-volume events), build/upgrade/destroy, target/attack/hit, status, objective updates, reward/unlock, mission end, invalid action and checkpoint. Events contain tick, sequence, involved IDs and payload. Agents consume structured observations and event deltas, not narration alone. Player visibility mode cannot reveal hidden information unavailable to visual players; full-state mode is separate.

## Saving and replay
Serialize a canonical state snapshot including RNG, pending commands and ID counters. Save atomically; record schema version, content hash, engine rules version and checksum. Replay from initial snapshot + ordered commands and compare periodic hashes. Canonical serialization sorts keys/entity IDs and excludes transient render/transport metadata. Resume at a tick boundary. Reject unknown versions clearly or provide tested migration.

## Visual attachment
Attach or detach rendering without restarting state or altering tick order. Draw map, actors, tower ranges, paths and effects based on snapshots and events. In fast-forward, visuals may sample or omit frames but never skip simulation ticks. A replay viewer may scrub by restoring a checkpoint and replaying commands. Same observations and commands govern interactive visual/headless modes.

## Performance and failure
Advance with explicit max ticks/commands per request; stop on terminal state, budget or requested decision event. Batch runner isolates sessions/seeds, captures errors and distinguishes invalid input, timeout/budget, engine exception and legitimate defeat. No infinite wait for a blocked enemy or unresolved wave: report diagnosable stuck conditions. Measure throughput, memory, path recomputes and event volume; set targets after benchmark.

## Implementation milestones
Core state/ticks and canonical hash → content validation → grid and placement/pathing → wave scheduler and enemy movement → player/tower combat → rewards/skills and mission transitions → CLI/API and replay → renderer adapter → parity and batch testing. Each subsystem must have deterministic fixtures.

See [agent protocol](AGENT_PLAY_PROTOCOL.md), [content model](CONTENT_DATA_MODEL.md) and [simulation tests](../tests/SIMULATION_TESTS.md).
