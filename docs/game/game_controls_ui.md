# Controls and game interface

Proposed prototype interface. Final camera, platforms and input schemes are open.

Top-down 2D candidate controls: WASD or arrows move; pointer aim/select; primary click shoots or places selected object; Escape cancels selection or pauses; hotkeys select build/repair/weapon slots. Separate combat and build modes so placing a tower does not fire a weapon. Make bindings configurable when practical. Provide non-pointer alternatives for selection.

HUD: camp and player health, resources, ammunition, wave number and phase, objective tracker, selected weapon/tool, tower palette, wave start, pause and speed controls (development). Map shows spawn/goal indicators, prospective route, tower range, elevation zones, threat markers and interactable status.

On build preview, indicate valid/invalid placement via shape/text as well as color. On failure show a specific reason. On damage show source, impact and protected objective status. Reward screen shows what was granted, why and what is newly available. For transition missions show required and optional objectives separately.

Headless commands must expose equivalent actions and observations; UI convenience must not grant extra abilities. A dev spectator overlay may expose complete internal state, but normal player/agent observations use the chosen visibility policy.
