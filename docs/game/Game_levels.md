# Levels and campaign progression

A level is a scenario, not necessarily a whole camp. Each camp can host a sequence of defense levels, optional local missions and transitions. Difficulty controls wave composition and count; campaign progression introduces mechanics in readable steps.

## Proposed campaign outline
| Chapter | Region / candidate camp | New pressure | Example transition |
|---|---|---|---|
| 1 | Ruined city | Basic paths and towers | Supply run through abandoned streets |
| 2 | Hill village | Height and narrow lanes | Cliff rescue |
| 3 | Snow mountains | Weather, limited visibility | Igloo outpost escort |
| 4 | Desert | Open ground, heat hazards | Convoy and relay defense |
| 5 | Rainforest | Water routes, split platforms | Floating house recovery |
| 6 | Undersea settlement | Compartments and pressure hazards | Repair/extraction |
| 7 | Launch coast / aerial hub | Multiple routes, moving platforms | Flying train roof battle |
| 8 | Space station | Module isolation and vacuum boundary | Station repair |
| 9 | Moon outpost | Low-gravity design and limited supplies | Secure transfer craft |
| 10 | Mars | Combined threats and final survival defense | Establish refuge |

This order is not canon; combine, reorder or cut based on story and prototype results.

## Level schema
ID, chapter, map, mission/camp ID, entry prerequisites, difficulty profiles, wave set ID, objective set, build zones, player spawn/loadout, economy budget, scripted events, unlock/reward references, checkpoint, exit edges, tutorial tags and validation fixtures.

Proposed wave scheduling: introductory camp 3 waves, midgame 4–6, later camps 5–8, with configurable adjustments. These are provisional authoring values, not a commitment to final counts. Difficulty can change count, timing, composition and resources within authored bounds; never introduce an impossible route. Display actual wave count at briefing where narrative permits.

## Progression validation
All mandatory nodes reachable from the first level, at least one path to Mars, no unreachable mandatory unlock, all referenced maps and rewards exist, optional missions not required for basic completion, campaign graph cycles explicitly allowed only for replay/side content. See [skill tree](game_skill_tree.md) and [content model](../code/CONTENT_DATA_MODEL.md).
