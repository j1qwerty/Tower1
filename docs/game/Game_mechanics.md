# Game mechanics

All rules below beyond the original concept are proposed starting specifications for playtests.

## Scenario phases
Load scenario → briefing → preparation → active wave/mission → resolution → reward/intermission → next wave or mission exit. Pause freezes logical time. Victory and defeat are terminal for a run; retry creates a new run from an allowed checkpoint. Mission types may omit wave phases but use the same action and state model.

## Map, routing and placement
Use a cell graph initially; cells have walkability, buildability, elevation, terrain tags and movement costs. Spawns and protected goals are fixed in authored scenarios. Barricades, towers and static obstacles have separate blocking flags. A placement preview shows price, range, validity and route changes.

Proposed default: reject a placement if it disconnects any required ground spawn from its eligible goal, overlaps an occupied/protected cell, lacks resources or violates build limits. Validate atomically; invalid commands spend nothing. Recompute paths after committed topology changes. Ground enemies choose the lowest valid path cost with stable tie-breaking. Flyers, climbers, burrowers and siege enemies use explicitly declared navigation policies. If destruction or scripted events change a route, revalidate or use a documented fallback; never leave enemies stuck indefinitely. A destructible-wall scenario may deliberately allow siege routes and must advertise that exception.

Test a long maze against shorter layouts. Avoid an infinite kite/maze exploit through map bounds, limited materials, terrain or enemy diversity, not invisible punishment. Player traversal and enemy traversal may differ but must be explained.

## Combat
Towers select targets using documented modes (first, nearest, strongest or special). Attacks have a cadence, range, damage type, optional area and status effects. Weapon actions have ammunition/charges, reload or cooldown, aim direction/target and range. Movement is simulated with collision and declared speed; higher ground may grant sight or range advantage with counterplay. Exact bonuses are not decided.

Damage resolves in a fixed order: hit validation, damage modifiers, shields/armor, health, status/death, rewards. Use a declared friendly-fire rule per effect. Player health, revives and fail consequences need playtesting. Enemy death, leaks and despawns must count toward resolution once.

## Building and maintenance
Build, sell, repair, rotate (if direction matters), upgrade and dismantle are candidate actions. Preparation allows planned construction; combat construction and refund rates remain open. A destroyed barricade changes topology; damageable towers and camp structures may need repair. Communicate build limits, stock and cooldowns.

## Waves and objectives
Wave schedules contain timed spawn groups, possible multiple lanes and warnings. A normal wave ends only when all scheduled spawns and required live hostiles are resolved, not simply when a timer runs out. Defeat occurs on a declared failure objective, such as core destruction or critical survivor loss. Define tie-breaking when success and failure occur on the same tick (proposed: failure first). Optional objectives never silently replace mandatory ones.

## Player tools and interactions
Movement, weapon swap, aim/fire/reload, tool use, active skills, interact with camp, place defenses, repair and deploy a companion are candidate actions. Lizard drones may scout, retrieve or support attacks. They must not create unavoidable extra work while the player is fighting.

## Fairness
Telegraph incoming lanes, hazards, path changes, enemy abilities and elite phases. Show reasons for invalid actions. Provide pause and adjustable simulation speed in development. Avoid unavoidable hits and sudden hidden resource deductions. See [balance](game_balance.md).
