# Enemies and bosses

Proposed roster. Each creature should introduce readable behavior and a reason to vary defenses.

| ID | Concept | Role / counterplay |
|---|---|---|
| ENM-SWARM | Weird tiny insects | Many weak targets; area control |
| ENM-BEETLE | Armored beetle | Slow tough target; focused damage |
| ENM-MOTH | Floating luminous moth | Ignores normal ground barricades; anti-air |
| ENM-BOT | Rogue utility robot | Standard machine foe; disruption |
| ENM-SAPPER | Tool-eating robot | Attacks barricades under declared siege rules; intercept |
| ENM-LIZARD | Unfriendly mutated reptile | Fast climber or ambusher; warning and mobility |
| ENM-DREAM | Dream creature | Temporary phasing with readable vulnerable state |
| ENM-HIVE | Living nest | Spawns smaller threats; prioritize source |
| ENM-MIMIC | Animated household junk | Disguised until telegraphed reveal |
| BOSS-STORM | Giant surreal storm creature | Phased multi-lane pressure and exposed weak points |

## Enemy data
ID, faction, visual shape/tell, health/shield, armor, speed, movement class, goal policy, attack profile, path cost modifiers, ability cooldowns, status resistances, reward, threat rating, spawn constraints and counterplay hint.

Define enemy behavior as state transitions: spawn, move, attack/ability, recover, die or reach objective. A boss is an enemy with explicit phase transitions and scripted events, not hidden renderer logic. Summoned enemies need caps and wave completion semantics. Avoid immunity to all available loadouts. Introduce a counter before or with a threat that requires it.

The prototype needs only slow durable, fast weak and basic ground enemies first. Add a route-ignoring enemy and siege role once pathing is reliable.
