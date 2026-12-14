# Difficulty and balance

All numbers are trial values only. Difficulty should create different decisions, not merely health inflation.

## Initial hypothesis
| Parameter | Trial starting value |
|---|---|
| Grid | 24 × 16 cells |
| Simulation | 20 fixed ticks/s |
| Camp objective HP | 100 |
| Player HP | 100 |
| Starting materials | 100 |
| Barricade cost | 5 |
| General tower cost | 25 |
| Basic enemy HP / movement | 30 / 2 cells per second |
| General tower damage / cadence | 10 / 1 attack per second |
| Player direct weapon | 8 damage / 2 attacks per second |
| Introductory waves | 3 |

Values may be altered before or during playtests through versioned content. Record the content version for every result. These examples are not promises or tuned data.

## Difficulty knobs
Wave count, spawn interval, lanes, enemy composition, elite frequency, telegraph time, resources, repair availability, player recovery and optional objective constraints. Use bounded authored profiles and seeded variants. Do not silently adapt a difficulty setting in the middle of a run.

## Measures
Victory/failure by seed and policy; camp damage; player damage; time; cost spent by category; leak counts; tower/player contribution; route lengths; idle time; invalid actions; reward distribution. Compare multiple strategies with identical initial seeds and content, and record test limitations. No universal target win rate until real playtests establish a baseline.

## Playability hypotheses
Players should understand build failures, have time to respond to telegraphed threats, be able to recover from an early mistake on the introductory difficulty, and have at least two meaningful layouts on the test map. Avoid relying on one optimal maze or weapon. See [playability tests](../tests/PLAYABILITY_TESTS.md).
