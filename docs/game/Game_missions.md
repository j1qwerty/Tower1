# Missions

Mission types, examples and rewards are proposed unless directly specified in the original prompts.

## Mission record
Stable ID; chapter; camp/map; type; mandatory/optional; prerequisite IDs; briefing; entry loadout; objective list (required or optional); fail rules; enemy encounters or wave sets; checkpoints; hazards; rewards and unlock triggers; exits/next nodes; associated story/cinematic IDs; test scenario.

| Type | Example concept | Primary mechanic |
|---|---|---|
| Camp defense | Protect the last settlement through escalating waves | Route and tower planning + combat |
| Transfer / escort | Move survivors and supplies between camps | Mobile protection, route choices |
| Flying train | Fight on the roof of a flying train | Moving platform, wind, timed defense |
| Sniper | Cover an evacuation from high ground | Sight lines, precision, limited ammunition |
| Rescue | Extract survivors from a strange nest | Combat, navigation, return objective |
| Sabotage | Disable a rogue bot relay | Targeted encounters, timed escape |
| Drone recovery | Recover lizard drone eggs or repair a drone | Scout, retrieve, defend |
| Boss encounter | Defeat a creature with vulnerable phases | Counterplay, readable phases |
| Exploration / optional | Investigate a bizarre signal or a stranded home | Discovery, side rewards |
| Emergency defense | Survive a sudden local hazard or breach | Rapid tactical adaptation |

## Flow
Briefing → entry/checkpoint → objectives active → success/failure resolution → rewards → unlock next eligible nodes. Mission transition should carry approved persistent loadout and campaign flags; transient enemies and projectiles do not transfer. Mandatory mission completion gates the story graph. Optional missions may unlock alternate tools, cosmetics or side stories but the main route must remain viable without them.

## Proposed objective types
Defend target, survive waves or duration, reach exit, escort target, recover item, eliminate specified enemies, disable device, protect number of survivors, use an interaction, or complete a sequence. Each objective defines explicit success, failure and progress state. Optional objectives may fail without ending the run.

No mission-specific hard-coded rule should bypass the headless engine. Moving platforms, scripted hazards and encounters must have simulated state and observable events. See [levels](Game_levels.md).
