# Test strategy

No tests have been executed; this is the initial test plan.

| Layer | What it proves |
|---|---|
| Content/schema validation | Valid references, maps, waves, progression and unlocks |
| Unit | Pure state transitions, placement, pathing, combat, rewards |
| Integration | Complete seeded waves, missions, save/load and replay |
| Parity | Identical commands yield identical authoritative results with and without visuals |
| Batch/agent | Scenario solvability, bounded execution, regression and balance |
| Human playtests | Understandable choices, controls and fun |
| Studio | Review, file persistence, linked planning and image workflow |

Test fixtures identify requirement, setup, seed, content version, steps/commands, expected events and state, pass/fail reason and artifacts. Retain deterministic failing traces. Document observed behavior instead of inventing test results.

See [simulation tests](SIMULATION_TESTS.md), [playability tests](PLAYABILITY_TESTS.md) and [studio tests](PLANNING_STUDIO_TESTS.md). CI will be opt-in if added.
