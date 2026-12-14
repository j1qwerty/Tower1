# Architecture

The central constraint is **one gameplay authority**. Headless, 2D and eventual 3D experiences must use the same gameplay rules, not independent approximations.

## Logical components
1. Versioned content definitions: maps, waves, enemies, tower/weapon stats, missions, rewards and skills.
2. Simulation core: state, fixed logical clock, RNG, navigation, combat, objectives, economy and progression.
3. Command gateway: validation, scheduling, action results and observation policy.
4. Persistence/replay: initial snapshot, content hash, seed, command log, checkpoints and state hashes.
5. Adapters: CLI/agent API, 2D renderer, later 3D engine renderer; input maps to commands.
6. Planning studio: independent Next.js authoring UI and server-side file service, exports reviewed content snapshots.

Suggested dependency direction: adapters depend on simulation contracts; simulation depends only on content and deterministic utilities. Renderer never decides damage, death, objective success, resource spending or AI movement. Art/audio receive state and events. A visual physics engine may provide cosmetic motion only unless its gameplay effects are part of the shared deterministic contract.

## Technology choice
Next.js is required for the studio (it replaces the earlier standalone React/Vite approach). No language, game engine, 2D library, database, Blender or other asset tool is chosen for the game yet. Before implementation compare candidate core runtimes on determinism, 3D integration, agent access, test speed, deployment and maintainability. Avoid prematurely committing to a dual-language core. If a language/engine migration is necessary, retain content schemas and replay fixtures and require parity before replacing the core.

## Content and runtime separation
Draft planning data is never loaded by gameplay automatically. Approved exported content is immutable for a running session. Save files identify schema and content revision; loading mismatched content either migrates explicitly or returns a clear error.

See [simulation](HEADLESS_SIMULATION_ENGINE.md), [protocol](AGENT_PLAY_PROTOCOL.md), [data](CONTENT_DATA_MODEL.md) and [3D transition](3D_TRANSITION.md).
