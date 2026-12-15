# Tower1

A story-driven survival tower defense game. Tower1 is a working project name.

Humanity has been reduced to scattered survivor camps. The player defends them by shaping enemy paths with barricades, building unusual towers and fighting alongside them. Story and optional missions connect camps across Earth, underwater settlements, orbital infrastructure, the Moon and Mars. The first game follows the journey to Mars; a potential sequel returns to reclaim Earth and the Moon.

## Start here

- [Documentation index](docs/README.md)
- [Original user prompts](docs/prompt.md)
- [Game core](docs/game/gameCore.md)
- [Game mechanics](docs/game/Game_mechanics.md)
- [Roadmap](docs/ROADMAP.md)
- [Unity and C# implementation stack](docs/code/UNITY_CSHARP_STACK.md)
- [Headless simulation engine](docs/code/HEADLESS_SIMULATION_ENGINE.md)
- [2D playable prototype](docs/code/2D_PLAYABLE_PROTOTYPE.md)
- [Next.js planning studio](docs/code/NEXTJS_PLANNING_STUDIO.md)
- [Studio agent prompt: development, exploration and art direction](docs/code/STUDIO_AGENT_PROMPT.md)

## Branches

| Branch | Purpose |
| --- | --- |
| main | Initial game documentation and approved project baseline |
| planning | Active idea exploration, planning studio and concept review |

## Development priorities

Document and explore ideas first. Build the Next.js planning studio with file-backed working data. Implement a shared data-driven game simulation that agents can play without visuals. Validate playability using simple 2D shapes before making 3D assets. Unity and an independent C# simulation engine are selected. Use Unity for geometric 2D and final 3D presentation; URP is the proposed rendering pipeline and Blender the proposed asset tool.

All proposed story details, names, counts, balance values and unselected technology details remain subject to review. The Next.js game planning studio now lives at repository root with canonical file-backed planning data under `docs/temp/`.

## Planning studio commands

```bash
pnpm install        # or npm install
pnpm dev            # starts Next.js App Router studio on http://localhost:3000
pnpm test           # runs node:test persistence, security, validation & export suite
pnpm lint           # runs Next.js ESLint checks
pnpm build          # compiles production Next.js build
pnpm start          # starts production server on port 3000
```

CI, if added, must be opt-in (manual dispatch, an explicit [CI] commit marker or agreed release triggers).
