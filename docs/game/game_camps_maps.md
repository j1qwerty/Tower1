# Camps and maps

Each camp needs a believable reason to exist, protected objective, movement/build topology, survival problem, inhabitants, exit route and distinct combat decisions. The following are exploration concepts.

| Camp idea | Construction / atmosphere | Gameplay possibilities |
|---|---|---|
| City rooftops | Connected roofs, water tanks, makeshift bridges | Vertical firing positions, street lanes |
| Hill village | Terraces, stone houses, narrow paths | Switchbacks, multiple elevations |
| Himalayan-style outpost | Igloos, insulated tunnels, rope links | Snowdrifts, visibility, choke points |
| Desert refuge | Shade canopies, buried cisterns, solar salvage | Exposed routes, heat cycles |
| Rainforest floating homes | Boat houses, rope bridges, floating gardens | Water/land lanes, movable platforms |
| Undersea camp | Pressure domes, linked modules, exterior platforms | Compartments, airlock state, leak hazards |
| Aerial transport hub | Suspended docks and flying trains | Moving routes and temporary build zones |
| Space station | Rotating or modular corridors | Sealed bulkheads, resource isolation |
| Moon base | Regolith shelters, crater edges | Low-gravity authored movement, exposed travel |
| Mars refuge | Domes, lava-tube shelters, greenhouse modules | Multi-front defense and critical infrastructure |

## Map data
Cell/region coordinates, dimensions, elevation, terrain cost, movement mode permissions, spawn groups, goals, player spawns, buildable cells, permanent blockers, traversal links, vantage points, interactables, objective zones, hazards, camera limits, checkpoints and exit points.

A moving platform has its own local coordinates, transform over logical time and attachment rules. Simulation must define what happens to entities and projectiles on transitions. Use simplified equivalents for early tests; do not add full vehicle physics before it is necessary.

## Design checks
No disconnected required route at start; sufficient build space; at least two meaningful tactical options where appropriate; objectives reachable by player; visible hazard cues; no unavoidable kill zones; no unbounded maze. Map hazards must be data-driven and playable without rendering. See [mechanics](Game_mechanics.md).
