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
Next.js is required for the studio (it replaces the earlier standalone React/Vite approach). Unity and independent C# are selected by the user on 15 December 2026. The shared simulation is a pure managed C# library without UnityEngine, UnityEditor or renderer dependencies. A standalone .NET console adapter provides JSON Lines commands and replay; Unity 2D and Unity 3D adapters consume the same core. Target a Unity-compatible API surface (initial proposal: .NET Standard 2.1); verify the chosen Unity LTS compiler/runtime, scripting backend and serialization compatibility with a smoke test. Unity 6 LTS, URP and Blender are recommended implementation choices, with exact versions/configuration to be validated. See [stack and implementation boundaries](UNITY_CSHARP_STACK.md).

## Content and runtime separation
Draft planning data is never loaded by gameplay automatically. Approved exported content is immutable for a running session. Save files identify schema and content revision; loading mismatched content either migrates explicitly or returns a clear error.

See [simulation](HEADLESS_SIMULATION_ENGINE.md), [protocol](AGENT_PLAY_PROTOCOL.md), [data](CONTENT_DATA_MODEL.md) and [3D transition](3D_TRANSITION.md).
