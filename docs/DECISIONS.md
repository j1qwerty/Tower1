# Design decision register

| ID | State | Decision / question |
|---|---|---|
| D-001 | Established | Tower defense is the primary game mode; active combat supports it. |
| D-002 | Established | First playable implementation uses simple 2D shapes, final game is 3D. |
| D-003 | Established | Agent/headless and visual modes must obey the same rules. |
| D-004 | Established | First campaign begins on Earth and ends with reaching Mars; reclaiming Earth/Moon is a sequel premise. |
| D-005 | Established (updated by Prompt 5) | Planning studio uses Next.js at root with file-backed working data under docs/temp, replacing the original standalone React approach. |
| D-006 | Established | main carries initial/approved baseline; planning carries ongoing exploration. |
| D-007 | Open | Has humanity physically shrunk, or only dwindled in numbers? |
| D-008 | Open | Game name, protagonist, antagonist and cause of the disaster. |
| D-009 | Open | Camera and perspective for final 3D game, input devices and target platforms. |
| D-010 | Proposed | Grid-based 2D with deterministic fixed ticks; use a data-driven shared core. |
| D-011 | Proposed | Barricades cannot seal all required enemy routes; explicitly authored siege routes are an exception. |
| D-012 | Open | Whether building is permitted in combat, and at what cost/rate. |
| D-013 | Open | Campaign fail/retry, survivor loss, branching consequences and reward persistence. |
| D-014 | Established (2026-12-15) | Unity is the game engine; C# is the independent simulation language. Exact Unity LTS version, URP configuration, asset tools and deployment are subject to implementation validation. |
| D-015 | Proposed | Use limited resources and mutually exclusive high-tier upgrades to preserve meaningful choices. |
| D-016 | Open | Multiplayer, monetization and procedural/endless modes; outside the initial prototype. |

| D-017 | Established | Studio work follows three phases: functional app, individual idea exploration and prompt preparation, then overall art direction comparison. |
| D-018 | Established | Explore 3D art styles targeting low-end hardware including approximately 2 GB VRAM; user selects style before entity art generation at scale. Exact benchmark hardware and settings are open. |

| D-019 | Established (2026-12-15) | Independent C# simulation owns all authoritative gameplay and runs without Unity; headless CLI, Unity 2D and Unity 3D use the same core. |
| D-020 | Proposed | Unity 6 LTS + URP, Blender, .NET Standard 2.1-compatible core, modern supported .NET CLI, xUnit and Unity Test Framework. Validate compatibility before implementation. |

When approved: record date, exact user decision, alternatives considered, affected entity IDs, documents and tests. Preserve superseded decisions rather than editing history. Do not approve proposals on the user's behalf.
