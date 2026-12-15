# Requirements and boundaries

Source: [original prompts](prompt.md), including the later Next.js and art-direction instructions. Later decisions supersede earlier technology wording: Next.js for the studio, Unity and independent C# for the game. IDs are assigned for traceability.

| ID | Requirement | Primary specification |
|---|---|---|
| G-01 | Story-driven survival tower defense with many levels and survivor camps | game/gameCore.md |
| G-02 | Player-placed barricades create custom enemy routes; towers attack waves | game/Game_mechanics.md |
| G-03 | Active player combat including weapons, higher ground and skills | game/Game_weapons.md |
| G-04 | Camp waves depend on difficulty and progression | game/Game_levels.md |
| G-05 | Travel missions, mandatory story missions and optional rewarded missions | game/Game_missions.md |
| G-06 | Wave completion and special mission items unlock tools, towers, weapons and upgrades; branching skill tree | game/game_skill_tree.md |
| G-07 | Weird creatures, AI bots, insects, dream monsters and absurd towers | game/game_enemies.md; game/game_towers.md |
| G-08 | Camps across terrestrial terrain, underwater, space station, Moon and Mars | game/game_camps_maps.md |
| G-09 | Coherent Earth-to-Mars survival campaign; Part 2 returns to reclaim Earth and Moon | game/Game_story.md |
| G-10 | Unusual travel/combat such as flying-train roofs and lizard drones | game/Game_missions.md |
| T-01 | Documentation and idea exploration before implementation; Unity and C# selected | ROADMAP.md |
| T-02 | Geometric 2D prototype with working mechanics before 3D assets | code/2D_PLAYABLE_PROTOTYPE.md |
| T-03 | Data-driven agent-playable mode without visuals, with optional visuals using same rules | code/HEADLESS_SIMULATION_ENGINE.md |
| T-04 | Next.js planning app at repository root; file persistence in docs/temp | code/NEXTJS_PLANNING_STUDIO.md |
| T-05 | User input, assistant suggestions, accept/reject/comments, linked entities and unlock planning | code/NEXTJS_PLANNING_STUDIO.md |
| T-06 | Select ideas for visual exploration, review multiple images, regenerate with feedback | PLANNING_WORKFLOW.md |
| T-07 | Initial docs on main, active planning in separate branch, preserve original prompts | DEVELOPMENT_WORKFLOW in code/ |

| T-08 | Explore ideas individually and prepare detailed visual prompts before selecting overall art direction | code/STUDIO_AGENT_PROMPT.md |
| T-09 | Explore visually impressive 3D art styles with several comparable images and a provisional 2 GB VRAM performance target; user approval precedes entity image generation at scale | code/STUDIO_AGENT_PROMPT.md |

| T-10 | Unity for visual gameplay and an independent C# core for all authoritative rules, executable without Unity | code/UNITY_CSHARP_STACK.md |

## Boundaries and non-goals
Unity and the independent C# simulation are selected. Final asset pipeline and detailed renderer configuration remain open. No final assets, monetization, multiplayer, open-world scope, platform targets or final story canon have been approved. The first game is not the sequel. A complete mechanic test does not require final art, animation, sound or cinematic production.

The phrase “humans are shrunken to some few camps” could mean the population has dwindled to a few camps or that humans physically shrank. The baseline uses the former as a temporary interpretation; physical miniaturization remains an open story/design question. No decision on that interpretation has been made.

The planning studio is not the playable game. It manages decisions and content, and must not silently change an active playtest. The headless engine is not a separate simplified game. It is the same simulation accessed through a different interface.
