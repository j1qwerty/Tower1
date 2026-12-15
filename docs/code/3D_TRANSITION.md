# Transition to final 3D game

Final game is 3D, using Unity as the selected engine and the independent C# simulation as gameplay authority. Unity 6 LTS with URP and Blender are recommended; validate exact versions and asset workflow after 2D mechanics are proven.

## Unity technical proof criteria
Shared simulation integration or portable core; deterministic test/replay support; navigation and elevation; input/camera; scene and asset pipeline; platform targets; build/test workflow; performance on target hardware; licensing and team familiarity.

## Approach
1. Freeze a representative content/replay fixture set from 2D.
2. Build a small 3D vertical slice using placeholder meshes, without changing gameplay rules.
3. Map 2D cell/elevation and movement links to world coordinates through an adapter.
4. Separate authoritative collision, range, targeting and objectives from cosmetic physics and animation. If richer 3D behavior changes gameplay, update shared simulation and tests first.
5. Confirm headless and visual command parity, save/load, latency and readability.
6. Add approved assets and art direction, then expand maps and missions.

Do not discard simulation or tests merely because the renderer changes. Reuse the same compiled or source-shared core; do not port or duplicate gameplay rules into MonoBehaviours. Test both the standalone .NET runner and Unity runtime against golden replay fixtures. Final camera (first-person, third-person, top-down/hybrid) remains open and affects the design of higher ground and weapon aiming; evaluate with playable mockups.
