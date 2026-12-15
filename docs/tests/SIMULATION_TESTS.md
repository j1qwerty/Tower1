# Headless and simulation test cases

All cases planned, not run.

| ID | Scenario | Expected invariant |
|---|---|---|
| SIM-01 | Run same content/seed/commands twice | Same ordered gameplay events and canonical hashes |
| SIM-02 | Replay with rendering off/on; attach/detach mid-run | Same final state, rewards and outcome |
| SIM-03 | Place a barricade that changes a route | Valid cost once; enemies follow updated valid route |
| SIM-04 | Seal last required ground path | Typed rejection; no cost or topology change |
| SIM-05 | Invalid/occupied/protected/out-of-bounds cell, poor balance | No partial mutation |
| SIM-06 | Destroy barricade while enemies are moving | Correct topology revision and reroute |
| SIM-07 | Flight/siege class uses declared alternate policy | No accidental bypass for ordinary ground enemies |
| SIM-08 | Equal-cost paths and equal-priority targets | Stable selection independent of insertion order |
| SIM-09 | Attack out of range, on cooldown, no ammo | Reject or no fire per documented rule |
| SIM-10 | Simultaneous damage, status expiry, player death | Fixed order and declared outcomes |
| SIM-11 | Wave with delayed spawns, summons and leaks | Resolve only once when all required threats resolved |
| SIM-12 | Camp destroyed on final kill tick | Apply declared tie rule consistently |
| SIM-13 | Duplicate command/reward claim | No duplicate effects or grants |
| SIM-14 | Save/load during pending spawn, projectile and RNG sequence | Exact continuation and hashes |
| SIM-15 | Mismatched schema/content on load | Explicit rejection or tested migration |
| SIM-16 | Start mandatory mission before prerequisite | Rejected; optional reward not mandatory |
| SIM-17 | Unlock prerequisite/exclusive branch | Only eligible choices granted |
| SIM-18 | Batch runs exceed max ticks/actions | Return budget status, not false defeat |
| SIM-19 | Invalid commands or debug action in player mode | Typed rejection; no unauthorized mutation |
| SIM-20 | Fog/visibility observation vs visual information | No hidden entity or knowledge leak |
| SIM-21 | Campaign transition after reward | Correct persistent loadout/flags; no old transient entities |
| SIM-22 | Pause, step and speed changes | Logical time advances only as requested |
| SIM-23 | Skip cinematic headlessly vs watch | Same progression and narrative flags |
| SIM-24 | Corrupt content, missing references or impossible map | Validation before run with useful diagnostic |
| SIM-25 | Many enemies and dynamic paths | Bounded memory/time and no stuck wave; collect benchmark |
| SIM-26 | Replay from checkpoint then scrub/seek | Matching canonical state at target tick |
| SIM-27 | Multiple agents/runs using same scenario | Isolated state; independent seeds |
| SIM-28 | No renderer/audio packages loaded | Headless engine starts and completes fixture |

Use fixed seeds and explicit event/state expectations for deterministic tests, and generated maps/command sequences for invariants. Run property checks for nonnegative resources, unique IDs, one death/claim per entity or reward scope and valid required routes. Benchmarks are observations until limits are approved.

## C# / Unity integration gates
Build and test the pure C# core and CLI on a machine without Unity. Run the same golden replay fixtures under standalone .NET and the selected Unity scripting runtime/backend. Compare canonical state hashes at every checkpoint; test attach/detach, render frame-rate variation and time scaling. Confirm no UnityEngine/UnityEditor dependencies in the core. Measure 3D performance independently; 2 GB VRAM is not a guarantee. Tests remain planned until actually executed.
