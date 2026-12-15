# Tower1 — Game planning studio and creative exploration

This is the studio implementation and exploration handoff originally provided in response to Prompt 4, updated for the user's Next.js decision in Prompt 5.

## Repository

- Repository: https://github.com/j1qwerty/Tower1
- Working branch: https://github.com/j1qwerty/Tower1/tree/planning
- Baseline branch: https://github.com/j1qwerty/Tower1/tree/main

Perform all studio implementation and creative exploration on the `planning` branch. Do not modify `main`.

## 1. Understand the project

Before doing anything, read the original initial user prompt under **Prompt 1 only** in [docs/prompt.md](../prompt.md):

https://github.com/j1qwerty/Tower1/blob/planning/docs/prompt.md

Read it completely before reading other documents. Treat it as the primary source of the game's vision and requirements. The later Next.js selection and three-phase workflow in this handoff supersede the earlier standalone React implementation wording.

Then read all existing documents under `docs/`, including game design, architecture, planning studio, headless simulation, 2D prototype, sound and testing documentation. Review the current repository and commits before changing anything. Existing documents contain both user requirements and proposed ideas; do not assume proposals are approved. Understand the relationships between game systems.

## 2. Overall objective

Create a complete Next.js game planning, design and creative exploration studio. It is the central place where we explore, discuss, organize, review and finalize everything related to the game before developing the actual game.

Connect game concepts, mechanics, levels, missions, camps, maps, enemies, towers, weapons, tools, skills, upgrades, rewards, story, cinematics, sound and visual designs.

This is not the actual game. Do not implement the headless simulation engine, 2D playable game or 3D game during these phases.

# Phase 1 — Develop the Next.js planning studio

## 1.1 Technology and project structure

Use:

- Next.js with App Router and TypeScript. Next.js replaces the previously proposed standalone React/Vite application.
- Tailwind CSS v4 and pnpm.
- Next.js Route Handlers and a shared server-only file service using the Node.js runtime for filesystem access. Use Server Components for suitable reads and Client Components for interactive editors, graphs and reviews.
- Reusable components and a consistent design system.
- Appropriate graph visualization libraries for campaign and skill tree planning where needed.

Do not scaffold a separate Vite application or introduce a separate backend framework without a justified need. Choose compatible stable dependency versions and document them. The app must run locally or on a host with a persistent writable repository filesystem, not a static export or an ephemeral/read-only filesystem. Ensure reads reflect agent edits and mutations rather than stale caches.

The Next.js application must be located at the repository root. All persistent planning data, suggestions, comments, concept images, generation prompts, reviews and exports must be stored in files under `docs/temp/`. Do not use localStorage or IndexedDB as the primary data store. The data must be readable and editable by other AI agents directly through repository files without requiring the application to be running.

Suggested structure:

```text
Tower1/
├── src/
│   ├── app/
│   │   └── api/
│   ├── components/
│   └── lib/
│       └── server/
├── public/
├── package.json
├── next.config.ts
├── README.md
└── docs/
    ├── prompt.md
    ├── game/
    ├── code/
    ├── sound/
    ├── tests/
    └── temp/
        ├── ideas/
        ├── suggestions/
        ├── comments/
        ├── entities/
        ├── relationships/
        ├── decisions/
        ├── art-styles/
        ├── image-prompts/
        ├── image-jobs/
        ├── images/
        ├── reviews/
        ├── exports/
        └── history/
```

Adapt this structure if a better file organization is identified. Document the final structure and data format. Store original images in docs/temp and serve them through validated server routes rather than copying them into public.

## 1.2 Application design

Create a clean, fast, responsive desktop-oriented application suitable for extensive game planning. Remain usable with hundreds or thousands of ideas, suggestions, images and linked entities. Use consistent reusable components, accessible icons, search, filters, sorting, tooltips, modals, drawers and detail panels. Support light and dark themes. Avoid excessive decorative elements, unnecessarily large cards, excessive spacing and complicated navigation.

## 1.3 Application modules

### Dashboard

Show overall planning progress, game design categories, total ideas and suggestions, accepted/rejected/pending counts, items requiring further exploration or visual design, images awaiting review, unresolved decisions, missing relationships, recent activity and current exploration progress.

### Ideas and suggestions

Allow the user and agents to create detailed ideas and suggestions.

Each idea should support unique ID, name/category, short summary, detailed description, gameplay purpose, advantages/disadvantages, alternative approaches, related entities, implementation complexity, impact on playability, comments, status, source/author, revision history, related images and image generation prompts.

Provide intuitive icon-based actions: accept, reject, edit, comment, request revision, mark for further exploration, mark for visual exploration, link to another idea, archive and reopen. The user should be able to accept part of a suggestion without accepting the entire proposal; represent separately reviewable sections or sub-proposals explicitly. Rejected ideas remain accessible through history or filters. Do not permanently delete them by default.

### Game design catalog

Create dedicated views for:

- Game core and mechanics.
- Story, world and characters.
- Enemy factions, enemies and bosses.
- Towers and barricades.
- Weapons, tools and gadgets.
- Companions and drones.
- Player abilities, skills and upgrades.
- Resources, economy, rewards and unlocks.
- Difficulty and balancing.
- Camps, maps and environments.
- Levels, waves and missions.
- Vehicles and transportation.
- Environmental hazards.
- Cinematics.
- Music and sound effects.
- Game UI and controls.
- Art direction.

Use shared components and extensible data models instead of implementing each category as a completely separate system.

### Relationships

Every entity supports links to relevant entities. Example:

```text
Camp → Map → Level → Mission
                        ├── Enemy encounters
                        ├── Waves
                        └── Rewards
                            ├── Tower unlock
                            ├── Weapon unlock
                            └── Skill unlock
```

Show links in both directions. Opening a tower should reveal which missions unlock it, skills improve it, enemies it counters and camps it is associated with. Detect broken references, circular prerequisites, conflicting progression and missing dependencies.

### Campaign planner

Create an interactive campaign view for chapters, camps, levels, mandatory and optional missions, travel missions, story events, prerequisites, unlocks, alternative routes and campaign progression. Allow rearranging and connecting nodes; provide graphical and table views where appropriate.

### Skill tree and unlock planner

Plan branching skills, prerequisites, multiple tiers, specializations, mutually exclusive upgrades, tower/weapon upgrades, player and companion abilities, mission rewards, wave completion rewards and special item unlocks. Provide a progression timeline showing when each tower, weapon, skill, tool or ability becomes available.

### Visual exploration studio

Provide a module to explore entity appearance:

- Select one or multiple entities for visual exploration and view the queue.
- Read/edit detailed generation prompts and add visual requirements/comments.
- Export selected generation prompts and import images.
- Associate multiple images with one entity; compare side by side and preview larger.
- Approve/reject individual images and select preferred variants.
- Request regeneration with comments and preserve prior versions.
- Link approved concepts to other entities.
- Support bulk selection and batch export.

Workflow: select tower concept → mark for visual exploration → prepare detailed prompts → export generation request → generate variants → import → review/comment → approve or request regeneration → associate approved concept.

Do not require a paid image generation API. Manual export, generation and import must work independently. Provider integrations can be considered later.

### Art style explorer

Create a separate section supporting candidate art styles, detailed descriptions, technical constraints, style comparison, reference images, generated samples, advantages/disadvantages, estimated production complexity, performance considerations, user comments, shortlisting, approval and art direction rules. Once approved, a style becomes a shared reference for all future entity image prompts.

### Documents

Read and navigate all existing Markdown documents. Support rendering, search, table of contents, links between documents and entities, original prompt archive, proposed changes and revision information. Preserve original prompts unchanged. Keep proposed edits separate from accepted documentation.

### Export and agent collaboration

Select and export ideas, suggestions, approved entities, items requiring exploration or images, generation prompts, comments/regeneration instructions, unresolved decisions, entire categories and related entity groups. Offer Markdown and structured JSON where appropriate. Agents must be able to read exports, perform exploration and return structured suggestions for import. Document import/export formats and validate imports before writing.

## 1.4 File persistence

- Data survives refresh and process restart, including direct agent edits to canonical files.
- Each entity has a stable identifier and revision; related records remain consistent.
- Writes are safe and atomic where possible, with revision checks and a recovery strategy for multi-file changes.
- Invalid data is rejected with actionable errors; concurrent edits do not silently overwrite changes.
- Validate file paths and reject traversal and symlink escapes. Restrict image types/sizes; do not expose arbitrary file reads/writes or command execution.
- Removing an entity does not silently break relationships.
- Images and prompts remain associated with the correct records.
- Derived indexes can be rebuilt from stored files.

Avoid unnecessary database infrastructure. Keep server-only filesystem logic outside the client bundle. Local-only by default; evaluate authentication and access controls before exposing the studio over a network.

## 1.5 Phase 1 completion

Before moving to Phase 2, test all major workflows: file persistence, comments and suggestion reviews, entity relationships, campaign and skill tree planning, image import/export/review, art style explorer, accessibility and responsiveness. Fix bugs. Update implementation docs and README with exact pnpm commands; commit verified changes. Run appropriate lint, type checking, unit/integration tests, production build and browser workflow tests.

Do not settle for a static dashboard or mock application. The workflows must actually function.

# Phase 2 — Comprehensive game idea exploration

After the studio is functional, explore the game itself. Create a comprehensive collection of interesting, playable and connected ideas for the user to review.

## 2.1 Exploration rules

Explore **one idea, mechanic or design problem at a time**. Do not generate hundreds of shallow suggestions merely to fill the app.

For every topic:

1. Read the relevant original user requirements.
2. Read corresponding game documentation.
3. Review existing ideas and suggestions.
4. Understand relationships with other gameplay systems.
5. Explore several distinct possibilities.
6. Consider gameplay depth, fun, replayability and complexity.
7. Identify advantages, disadvantages and potential problems.
8. Add detailed suggestions to the studio.
9. Link relevant entities.
10. Prepare visual briefs and detailed image generation prompts where applicable.
11. Review for missing aspects and unnecessary complexity.
12. Move to the next topic.

Do not repeatedly suggest the same idea under different names. Do not approve suggestions on behalf of the user. Continue other topics while suggestions await review unless a pending decision directly blocks them.

## 2.2 Exploration order

Start with foundational game design before individual content:

1. Core game identity and gameplay experience.
2. Main gameplay loop.
3. Player movement and combat.
4. Tower defense mechanics.
5. Barricades and custom enemy routing.
6. Building and resource mechanics.
7. Enemy movement and pathfinding.
8. Waves and difficulty.
9. Player survival and camp defense.
10. Story, world and underlying catastrophe.
11. Campaign structure and Earth-to-Mars progression.
12. Camps and settlement designs.
13. Terrain, maps and environmental mechanics.
14. Mandatory and optional missions.
15. Travel and transportation missions.
16. Towers and barricade varieties.
17. Enemies, factions, creatures and bosses.
18. Weapons and personal combat tools.
19. Gadgets, companions and lizard drones.
20. Skills and upgrade trees.
21. Rewards, resources and economy.
22. Level progression and content unlocks.
23. Vehicles and unusual transportation.
24. Cinematics and storytelling.
25. Music and sound concepts.
26. Game UI, controls and accessibility.
27. Replayability and optional game modes.
28. Overall consistency, balancing and playability.

Expand or reorganize as necessary, but maintain a visible exploration checklist.

## 2.3 Creative direction

The game should be unusual, imaginative and fun. Do not restrict exploration to conventional military towers, ordinary zombies, standard weapons or generic post-apocalyptic environments.

Explore mutated household objects, living towers, evolved nail clippers, mutated shower heads, strange biological machines, dream creatures, rogue robots, unusual insects, lizard drones, floating rainforest settlements, Himalayan igloo camps, underwater settlements, flying trains, space station settlements, lunar outposts and Martian refuge camps. These are starting points, not limits.

Explore new ideas while maintaining a coherent world and meaningful gameplay. Every strange idea should serve a gameplay, narrative or visual purpose. Avoid complexity solely because an idea sounds interesting. Tower defense remains the core.

## 2.4 Detailed idea specification

For every significant idea, include relevant information:

- What it is, why it belongs, how it works and what makes it interesting.
- Player interaction, gameplay rules, strengths/weaknesses, counters/limitations.
- Upgrade possibilities, variations, relationships and campaign placement.
- Potential unlock conditions and story relevance.
- Implementation complexity and performance implications.
- Representation in the 2D prototype, behavior in the headless simulation and representation in the final 3D game.
- How to test whether it is enjoyable; open questions and alternatives.

Only include fields relevant to the idea.

## 2.5 Detailed image generation prompts

For every visually significant idea, prepare detailed image prompts and store them in the studio. This covers camps, environments, maps, enemies, towers, weapons, gadgets, vehicles, characters, cinematic scenes and other visual concepts.

Each prompt should describe, as applicable:

- Subject, purpose and gameplay function.
- Appearance, silhouette, shape language, proportions and scale.
- Materials, distinctive features, color considerations and environmental context.
- Camera angle, composition, lighting and important gameplay-readable details.
- Elements to preserve, elements to avoid and desired image type.
- Potential visual variations, approved references and performance/asset production considerations.

Prepare distinct prompts where useful: main concept illustration, multiple visual variations, front/side/rear views, isolated game asset concept, in-game perspective, environmental establishing shot, gameplay-focused layout, upgrade evolution concept and ability/attack visualization.

Do not write generic prompts such as “create a beautiful futuristic tower or monster.” A different image generation agent must be able to understand the intended design without reading the entire repository.

At this stage, individual entity prompts focus primarily on subject design and gameplay requirements. **Do not finalize or mass-generate entity images before the overall art style has been selected in Phase 3.** Limited preliminary exploration is allowed when necessary; label it non-canonical.

## 2.6 Phase 2 completion

Ensure every major category has been explored, suggestions are detailed, related ideas connected, alternative approaches available, visual prompts prepared, conflicts identified and outstanding decisions visible. The user should be able to review all of this through the studio. Keep existing docs consistent with established requirements. Maintain an exploration progress document under docs/. Commit significant completed exploration groups.

# Phase 3 — Overall game art direction and visual style

The final game will be 3D. We want a distinctive, visually impressive game that performs well on low-end hardware, including computers with approximately 2 GB of dedicated graphics memory. The goal is not photorealism; it is memorable, cohesive, attractive art direction within a practical technical budget.

2 GB VRAM is a proposed minimum performance target, not a guarantee. Establish actual compatibility later with specific GPU/CPU, resolution, settings and representative gameplay benchmarks.

## 3.1 Explore multiple art directions

Explore at least six substantially different art directions. Possible starting points: stylized low-poly 3D, stylized hand-painted 3D, miniature diorama environments, toy-like or clay-like 3D, retro 3D with modern composition/lighting, cel-shaded 3D, surreal cartoon-inspired 3D, simplified painterly 3D and hybrid stylized/semi-realistic approaches.

Do not treat the list as exhaustive. Develop original combinations with better visual identity and performance. Avoid making every candidate a generic low-poly indie style.

## 3.2 Art style requirements

Evaluate each style for visual appeal, distinctive identity, low-end performance, memory requirements, geometry, textures, materials/shaders, lighting/rendering complexity, environmental scalability, enemy/tower/combat readability, animation complexity, asset creation difficulty, consistency across environments, suitability for absurd creatures and objects, survival storytelling, large waves, potential camera perspectives and long-term production effort.

Explore strong silhouettes, carefully selected palettes, simplified geometry, modular assets, texture atlases, efficient materials, baked lighting where appropriate, limited dynamic shadows, level-of-detail systems, GPU instancing, object pooling, culling, efficient particles, scalable quality settings and strategic visual detail.

These techniques are candidates, not mandatory engine-specific decisions. Unity and an independent C# simulation have since been selected by the user. Use these as design constraints; Unity 6 LTS, URP and Blender are recommended for implementation. Do not implement gameplay during studio exploration or treat any art style as approved. See [UNITY_CSHARP_STACK.md](UNITY_CSHARP_STACK.md).

## 3.3 Comparable visual test scenes

Generate several images for each candidate style. For fair comparison, use the same subjects and gameplay scenes in each style, with comparable framing and content.

Suggested shared subjects:

1. A ruined city survivor camp.
2. A Himalayan mountain camp with unusual igloo settlements.
3. A rainforest settlement with floating boat houses.
4. A mutated shower head tower.
5. An evolved nail clipper tower.
6. Strange enemies, including insects, robots and dream creatures.
7. The player with a lizard drone.
8. A large tower defense battle.
9. A flying train mission.
10. A Mars settlement.

Include attractive concept art and practical in-game-looking views. A style should not be chosen just for cinematic illustration quality; it must also produce readable, achievable game assets and environments.

Prepare detailed prompts for each candidate and test scene. Use image generation tools when available. If unavailable, export complete generation jobs with prompts and required variants. Do not pretend that prompts or placeholders are generated images. Store/import actual generated images and link them to candidate styles and test subjects.

## 3.4 Art style comparison

Create a comparison view showing the same subject in different styles, multiple images per style, technical considerations, advantages/disadvantages, estimated production effort, performance considerations, gameplay readability and suitability across environments.

The user can approve, reject, shortlist, comment or request further exploration of styles. Allow combining selected characteristics into a new candidate.

## 3.5 Art style selection gate

Do not independently choose the final art style. Complete exploration, prepare visual samples, provide comparisons and present them for user review. Wait for explicit user approval before marking a direction final.

Once selected, create a comprehensive art direction guide under docs/game/. Define:

- Overall visual identity, shape language, proportions and geometry conventions.
- Materials, textures, palettes and lighting.
- Environment, character, creature, tower and weapon design.
- Animation, effects and gameplay readability.
- Performance targets and asset optimization guidelines.
- Acceptable and unacceptable visual approaches and approved reference images.

Create a reusable master art style prompt. All future generation prompts reference the approved guide, master style prompt and relevant reference images.

## 3.6 Entity image generation after style approval

Only after approval, generate individual entity images at scale. Revisit all Phase 2 prompts and incorporate approved art direction, shared visual conventions, relevant references, consistent proportions/materials, gameplay readability and entity-specific technical and creative requirements.

Generate multiple useful variations for significant entities, add every variant to the studio, preserve rejected/older versions and support regeneration with user comments. The goal is a comprehensive visually consistent concept collection covering the game.

# Project-wide instructions

## Keep planning and implementation separate

This project currently concerns game planning and creative exploration. Do not implement actual gameplay during these phases. Keep the headless simulation, 2D prototype and final 3D requirements in mind when evaluating ideas. Proposed mechanics must eventually work through the shared simulation without relying on rendering, visual effects or animations for authoritative gameplay logic.

## Documentation

Maintain the existing documentation structure: implementation in docs/code/, testing in docs/tests/, working planning and creative material in docs/temp/, general docs directly in docs/. Maintain a progress checklist with current phase, completed/pending tasks, exploration categories, approved decisions, open questions, known issues, blockers and next steps.

Preserve original user prompts in docs/prompt.md without rewriting; append new user prompts when appropriate. Do not promote proposed ideas into approved game documentation without user acceptance.

## Git and development workflow

- Work exclusively on planning. Review existing content before changes.
- Implement and verify significant features individually; commit meaningful verified changes.
- Use pnpm for local development.
- Do not commit node_modules, .next, generated builds, secrets or unnecessary temporary files. Do not ignore canonical planning data in docs/temp by default; agree how to track large image assets.
- Do not configure GitHub Actions to run on every commit. If necessary use manual dispatch or an explicit [CI] marker; skip ordinary commits.
- Keep README and implementation docs updated.

## Quality expectations

Be thorough without unnecessary complexity. Prioritize game playability, creative depth, coherent design, meaningful player decisions, clear planning workflows, connected game systems, maintainable file-backed data, consistent art direction, low-end hardware performance and practical future implementation.

Do not stop after writing another implementation plan. Begin Phase 1 by inspecting the repository and implementing the functional Next.js planning studio. Continue through applicable phases, testing and committing completed work. Stop at explicit decision gates, particularly final art style selection. Report real blockers and unverified work; never claim tests or image generation succeeded if they did not.
