# Development roadmap

Each stage has an exit gate. Do not skip playability validation for art production. No dates or estimates are committed.

| Stage | Work | Exit gate |
|---|---|---|
| 0 — Baseline | Original prompts, requirements, initial design and technical docs | Docs linked and reviewed; proposals marked |
| 1 — Planning studio | File-backed Next.js interface; ideas, links, comments, approvals, image review and export | A complete idea-to-approved-content workflow survives reload |
| 2 — Core simulation | Independent C# core, content loader, deterministic ticks, grid, paths, waves, towers, player combat, agent interface | Seeded replay and headless tests pass; no renderer dependency |
| 3 — 2D vertical slice | Unity 2D adapter, one playable camp, active combat, transition mission, rewards, next camp | Human and agent complete same scenario using same rules |
| 4 — Expanded prototype | Terrain, multiple camps, branchable upgrades, mission variety, enemy roles, saves and difficulty | Campaign progression, recovery and balance checks pass |
| 5 — Campaign design freeze | Approved story, level graph, unlocks and art direction for first production slice | Dependencies consistent; scope and targets approved |
| 6 — 3D technology proof | Unity 3D/URP technical proof; validate asset pipeline, parity, controls, camera and performance | Same simulation contracts and replay fixtures validated |
| 7 — 3D production | Build maps, assets, animation, sound, cinematic presentation and accessibility | Playable campaign, regression suite, performance and usability gates |
| 8 — Release preparation | Packaging, QA, bug fixes, distribution and release docs | Release acceptance criteria agreed and met |

Stages 1 and 2 can overlap only after the relevant content contracts are stable. Later design ideas remain in planning rather than expanding the prototype without review. See [test strategy](tests/README.md).
