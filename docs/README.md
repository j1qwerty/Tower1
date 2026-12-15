# Project documentation index

Status: initial baseline. All concrete examples, numerical values, proposed names and story explanations that are not in the original prompts are **proposals**, not approved content.

## Read first
- [Original prompts](prompt.md) — source of user requirements.
- [Requirements and boundaries](REQUIREMENTS.md) — separates requirements from decisions still open.
- [Roadmap](ROADMAP.md) — planning, simulation, prototype and 3D milestones.
- [Decisions](DECISIONS.md) — record what is accepted and what needs approval.
- [Planning workflow](PLANNING_WORKFLOW.md) — how the planning branch and studio work.
- [Glossary](GLOSSARY.md) — shared terminology.

## Game design
- [Game core](game/gameCore.md)
- [Mechanics](game/Game_mechanics.md)
- [Missions](game/Game_missions.md)
- [Weapons](game/Game_weapons.md)
- [Towers](game/game_towers.md)
- [Levels](game/Game_levels.md)
- [Camps and maps](game/game_camps_maps.md)
- [Cinematics](game/Game_cinematics.md)
- [Story](game/Game_story.md)
- [Skill tree](game/game_skill_tree.md)
- [Enemies and bosses](game/game_enemies.md)
- [Resources, rewards and economy](game/game_economy.md)
- [Difficulty and balance](game/game_balance.md)
- [Controls and interface](game/game_controls_ui.md)
- [Visual design](game/game_visual_design.md)

## Implementation
- [Unity and independent C# technology stack](code/UNITY_CSHARP_STACK.md)
- [Architecture](code/ARCHITECTURE.md)
- [Headless simulation engine](code/HEADLESS_SIMULATION_ENGINE.md)
- [Agent play protocol](code/AGENT_PLAY_PROTOCOL.md)
- [Content data model](code/CONTENT_DATA_MODEL.md)
- [2D playable prototype](code/2D_PLAYABLE_PROTOTYPE.md)
- [Next.js planning studio](code/NEXTJS_PLANNING_STUDIO.md)
- [Studio agent prompt](code/STUDIO_AGENT_PROMPT.md)
- [3D transition](code/3D_TRANSITION.md)
- [Development workflow](code/DEVELOPMENT_WORKFLOW.md)

## Sound and testing
- [Sound direction](sound/README.md), [music](sound/MUSIC.md), [sound effects](sound/SOUND_EFFECTS.md)
- [Test strategy](tests/README.md), [simulation tests](tests/SIMULATION_TESTS.md), [playability](tests/PLAYABILITY_TESTS.md), [planning studio tests](tests/PLANNING_STUDIO_TESTS.md)
- [Temporary data boundary](temp/README.md)

## Document conventions
Use stable IDs for entities and cross-reference related records. Use **requirement** for an instruction established by the user, **proposal** for an unaccepted idea and **decision** only for an explicit approval. Do not silently turn brainstormed content into canon. Every future implementation should trace back to a requirement or approved decision. All documents here are design specifications, not proof of implemented functionality.
