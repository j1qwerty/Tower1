# Skill tree and unlocks

User requires branching upgrades, with some branches extending deeper. The tree should connect to wave rewards, special mission items, weapons, towers, tools and player skills.

## Candidate branches
| Root | Branch | Deeper options |
|---|---|---|
| Engineering | Efficient construction | Material recovery → advanced field fabrication |
| Engineering | Durable defenses | Barricade resilience → emergency reinforcement |
| Tower control | Targeting | Priority control → specialized targeting logic |
| Tower control | Elemental effects | Slow specialization → area control, or damage specialization |
| Marksman | Precision | Stability → elite targeting |
| Marksman | Mobility | Quick swap → agile repositioning |
| Survival | Recovery | Repair proficiency → emergency repair |
| Survival | Resilience | Armor → hazard resistance |
| Companion | Lizard scout | Extended sensing → remote marking |
| Companion | Lizard support | Retrieval → defense assistance |

These are not approved nodes. Keep early branches small and understandable; add deep specialization only after the base loop works.

## Node model
ID, name, description, category, tier, prerequisites (AND/OR), cost, effect IDs, max ranks, exclusive group, acquisition source, respec policy, unlock targets and related entities. Validate prerequisite graph, reachable acquisition sources and compatible effects.

## Acquisition
Wave completion can grant materials, points or a new unlock. Special mission items can gate unique nodes or tools. Unlock permission, buying, owning, equipping and ranking up are separate states. Proposed rule: rewards are granted once per declared reward scope; replay behavior is explicit. A player must never be required to spend a scarce optional reward to progress through a mandatory story gate.

## UI
Show the tree as linked nodes with locked, available, acquired, maxed and excluded states. Preview costs, prerequisites, effects and future branches. Indicate when an unlock comes from a future mission. The planning studio should show both forward (mission → unlock) and reverse (skill → sources) relationships.
