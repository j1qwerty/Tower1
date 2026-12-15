# 2D playable prototype

## Technology
Unity 2D (selected engine), with geometric placeholders and a thin presentation/input adapter over the independent C# simulation. No Unity physics or frame callbacks decide authoritative movement, damage, resource spending or objectives. Use the same content and replay fixtures as the standalone headless runner. See [stack](UNITY_CSHARP_STACK.md).

## Goal
Prove that placing barricades, shaping routes, building towers and actively fighting produces interesting decisions. Use only geometric placeholders, with no final art, music or animation requirements. It must exercise the actual simulation used by headless agents.

## Proposed first vertical slice
A top-down rectangular grid with two enemy entrances, one defended camp objective, buildable and blocked terrain, a reachable elevated firing zone, and a player spawn. Three introductory waves: simple ground enemies, a mixed faster/tougher wave, then a mixed pressure wave. After success, show rewards and unlock a short mandatory transfer mission leading to a second small camp. Include one optional mission with a distinct reward once the base slice is stable.

### Placeholder legend
Player = labeled circle; enemies = different colored/patterned dots with silhouettes for class; barricade = square/line; general damage tower = triangle; slowing tower = hexagon; camp = large rectangle; goal/spawn = marked tiles; projectiles = lines/dots; high ground = outlined/shaded region. Do not rely on color alone. Use text for IDs or names in inspection mode.

## Required mechanics
- Grid movement, collision, navigation and live route preview.
- Build/repair/sell/upgrade validation and resource costs; reject full route blockage under default policy.
- Fixed-tick waves and enemy movement, tower target/range/attacks, enemy death/leak and camp damage.
- Player movement, aiming, direct weapon, alternative weapon, reload/cooldown and repair; vantage advantage.
- Multiple wave difficulty profiles and visible phase/wave counts.
- Camp success/failure, retry, rewards, unlock choice, carryover to mission/camp.
- Headless command access, pause/speed controls, event inspector and replay.
- Optional mission and branchable skills in the expanded slice, with same content/commands.

## Screen flow
Scenario selector → briefing → grid preparation → start wave → active defense → intermission/upgrade → next wave → outcome → reward/mission selection → transfer → next camp. Terminal state shows reason and retry/back. Debug panel toggles paths, entity IDs, tick, event log and observation mode. Normal HUD remains readable without debug overlay.

## Delivery steps
P1: render map and input using a trivial fixture; no gameplay logic in renderer.
P2: placement/pathing, waves, towers and damage.
P3: active player combat and higher ground.
P4: rewards, upgrades, difficulty and mission transition.
P5: optional mission, alternative enemy navigation and companion trial.
P6: run parity fixtures, seeded batch tests and human playtests; adjust data rather than rewriting UI rules.

## Acceptance criteria
A person can complete or fail a camp; the placement preview matches authoritative validity; enemies reroute predictably; no stuck waves; tower and player contributions matter; costs and rewards reconcile; retry/replay works; same command trace in headless/visual mode gives the same state hashes and result; the transfer and optional mission graph work. No external production assets required.

Out of scope: polished 3D art, full campaign, advanced physics, multiplayer, final art production or production optimization. See [playability tests](../tests/PLAYABILITY_TESTS.md).
