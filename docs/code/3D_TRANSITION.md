# Transition to final 3D game

Final game is 3D, but no engine or asset tool is approved. Unity and Blender are candidate tools named in the original prompt. Explore alternatives after the 2D mechanics are validated.

## Selection criteria
Shared simulation integration or portable core; deterministic test/replay support; navigation and elevation; input/camera; scene and asset pipeline; platform targets; build/test workflow; performance on target hardware; licensing and team familiarity.

## Approach
1. Freeze a representative content/replay fixture set from 2D.
2. Build a small 3D vertical slice using placeholder meshes, without changing gameplay rules.
3. Map 2D cell/elevation and movement links to world coordinates through an adapter.
4. Separate authoritative collision, range, targeting and objectives from cosmetic physics and animation. If richer 3D behavior changes gameplay, update shared simulation and tests first.
5. Confirm headless and visual command parity, save/load, latency and readability.
6. Add approved assets and art direction, then expand maps and missions.

Do not discard simulation or tests merely because the renderer changes. If porting core language is unavoidable, require versioned schemas and cross-runtime golden replay parity before retiring the original. Final camera (first-person, third-person, top-down/hybrid) remains open and affects the design of higher ground and weapon aiming; evaluate with playable mockups.
