# Tower1

A story-driven survival tower defense game. Tower1 is a working project name.

## Game concept

Humanity has been reduced to scattered survivor camps. The player helps these camps survive, protects civilians and travels between settlements as the story unfolds.

Tower defense is the core gameplay. Players build towers and place barricades to shape enemy routes, defend camps against waves and fight alongside their defenses using personal weapons, skills and equipment. Between camp defenses, the player takes part in story missions, travel, rescue, exploration and optional combat challenges.

The world combines unusual creatures, rogue AI, insects, dream monsters and absurd defensive inventions. Camps span cities, mountains, deserts, rainforests, underwater settlements, space stations, the Moon and Mars.

The first game follows humanity's journey from Earth to Mars in search of survival. A potential sequel follows the return to reclaim Earth and other lost settlements.

## Development approach

1. Document the game concept, mechanics and requirements before implementation.
2. Explore and refine ideas in a React-based game planning studio with file-backed data, linked game entities, suggestion review, comments and concept image review.
3. Build a simple playable 2D prototype with geometric placeholder graphics. Prioritize mechanics, balance, player decisions and fun rather than assets.
4. Design a shared simulation with a headless mode for agents and automated tests, plus an optional visual mode using the same gameplay rules and state.
5. Move toward the final 3D game once the core gameplay is proven. Engine, modeling tools, asset pipelines and other implementation details remain open.

## Repository branches

| Branch | Purpose |
| --- | --- |
| `main` | Initial game documentation and the approved project baseline. |
| `planning` | Active idea exploration, planning documents, React planning studio and concept review. |

## Planned documentation structure

```text
docs/
  prompt.md
  game/
    gameCore.md
    Game_mechanics.md
    Game_missions.md
    Game_weapons.md
    game_towers.md
    Game_levels.md
    game_camps_maps.md
    Game_cinematics.md
    Game_story.md
    game_skill_tree.md
  code/
  sound/
  tests/
  temp/
```

- `docs/prompt.md`: Record the user's original project prompts.
- `docs/game/`: Game design, story, mechanics, content and progression.
- `docs/code/`: Technical design, implementation plans and simulation contracts.
- `docs/sound/`: Music, ambience and sound effects.
- `docs/tests/`: Test plans, simulation scenarios and playability checks.
- `docs/temp/`: Working planning studio data, suggestions, comments and concept review records. The React app itself will be at the repository root.

General project documents will be kept directly in `docs/`. The structure above is planned, not yet implemented.

## Project status

Repository initialization. No game code, assets, engine or planning studio has been implemented yet.

Game design comes first. Proposed ideas remain proposals until reviewed and accepted. Automated CI, if added, must be opt-in (for example, a `[CI]` commit marker or manual dispatch), not run on every commit.
