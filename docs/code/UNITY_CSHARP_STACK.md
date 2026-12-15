# Unity and independent C# simulation

Decision (2026-12-15): Unity is the game engine. The simulation must be an independent C# library, not Unity gameplay scripts. Existing Next.js planning studio remains unchanged. The selected engine does not change the art approval gate.

## Technology stack

| Component | Choice / status |
|---|---|
| Visual game | Unity (selected); supported Unity 6 LTS release recommended, exact version to pin |
| Shared gameplay | Pure managed C# library (selected); target Unity-compatible .NET Standard 2.1 API surface initially, verify compiler and runtime |
| Standalone runner | Supported modern .NET console app, JSON Lines CLI, optional local HTTP adapter |
| 2D prototype | Unity 2D, simple shapes, no production assets |
| 3D presentation | Unity URP recommended; Blender recommended for models and animation |
| Content | Versioned validated JSON exported from Next.js studio |
| Testing | xUnit or equivalent for core, Unity Test Framework for integration; opt-in CI only |
| Assets | Concept images under docs/temp; approved production assets in Unity project / source art directory, not automatically promoted |

## Dependency boundary

Next.js studio -> validated content snapshot -> C# simulation -> headless CLI / Unity 2D adapter / Unity 3D adapter.

Core owns deterministic fixed ticks, map/pathfinding, placement validity, waves, movement, targeting, damage, player actions, objective resolution, economy, unlocks, saves and replay. No UnityEngine, UnityEditor, MonoBehaviour, Time.deltaTime, Unity random, scene objects or engine physics in authoritative code. Input, rendering, animation, audio and cosmetic physics belong to Unity adapters. If a 3D feature needs authoritative collision or line of sight, define it in the shared rules and expose it to the headless runner. Never use visual events to decide gameplay results.

Use a custom grid graph, stable tie-breaking and reverse distance/flow fields where profiling justifies them. Validate every barricade placement against all required routes. The core advances on explicit ticks, not display frames. Record accepted commands, content hash, RNG state and canonical checkpoints. CLI and visual clients use the same command/observation model.

## Proposed layout (not yet implemented)

```text
game/
  Tower1.sln
  Tower1.Core/
  Tower1.Headless/
  Tower1.Tests/
  Tower1.Benchmarks/
  Tower1.Content/
  Unity/
    Assets/
    Packages/
    ProjectSettings/
art/
  Blender/
  Textures/
  SourceAssets/
```

Use a local Unity package or verified compatible compiled assembly to integrate the core; choose one source of truth and do not maintain duplicate copies. Test JSON serializer, numeric determinism, IL2CPP/AOT if used and language/API compatibility before committing to the packaging method. The .NET CLI should not depend on the Unity editor or licence.

## Implementation order

1. Validate C# library/CLI/Unity integration with a tiny deterministic fixture.
2. Implement and test headless movement, placement/pathing, waves, towers and combat.
3. Make a Unity 2D playable slice using the same content and commands.
4. Add progression, missions and replay; run agent and human playtests.
5. Build a Unity 3D representative camp with placeholder meshes and benchmark it.
6. Adopt approved art direction and production assets; expand campaign.

## Performance acceptance

Proposed target: 2 GB dedicated VRAM, 720p at 30 FPS minimum, 1080p desirable. A specific GPU, CPU, RAM, driver, resolution, quality preset, peak enemy count and representative map must be recorded. Measure frame-time percentiles, graphics memory, CPU simulation time, allocations and load times in a standalone build, not only in editor. Use modular geometry, shared texture atlases, baked lighting where appropriate, instancing, pooling, LODs, culling and bounded particles. No performance claim until measured.

## Open decisions

Exact Unity version and scripting backend, camera perspective, asset/animation pipeline, benchmark hardware, final art direction, target platforms and balance values. No engine installation, code scaffolding or tests were performed by this documentation update.
