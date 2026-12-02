# Paired upkeep variants for late peace — 2 December 2026

After the seed-29 surplus diagnosis, two temporary **in-memory** rules were compared against the current game: add 1¤ monthly upkeep to every Workshop, or add 1¤ monthly upkeep to every Milestone. The runner loaded the same versioned development catalog used by `engine.js`, then played nine 240-month Parthia-observer campaigns across seeds 29, 503 and 2027. Each state was upgraded through a save-copy every 24 months. No variant changed the playable files.

The first attempt at this experiment accidentally mutated an unversioned module instance; its identical outputs were discarded. A 120-month sanity check with the correct module showed the Workshop variant changing seed-29 Senate treasury from 2,469¤ to 177¤, confirming the variant reached the actual budget. The table below is from the corrected full run.

| Seed | Rule | Senate month-120 treasury | Month-240 treasury | Month-240 net/month | Month-240 land | Workshops / Milestones |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 29 | Current | 2,469 | 10,476 | 104 | 57 | 57 / 57 |
| 29 | Workshop upkeep +1 | 177 | 2,261 | 51 | 57 | 57 / 57 |
| 29 | Milestone upkeep +1 | 2,469 | 6,486 | 47 | 57 | 57 / 57 |
| 503 | Current | 1,178 | 6,251 | 67 | 47 | 47 / 47 |
| 503 | Workshop upkeep +1 | 120 | 534 | 36 | 54 | 54 / 36 |
| 503 | Milestone upkeep +1 | 1,178 | 2,538 | 20 | 47 | 47 / 47 |
| 2027 | Current | 960 | 6,284 | 69 | 48 | 48 / 48 |
| 2027 | Workshop upkeep +1 | 100 | 147 | 25 | 48 | 48 / 26 |
| 2027 | Milestone upkeep +1 | 960 | 2,516 | 21 | 48 | 48 / 48 |

The Workshop variant reduces early reserves sharply, and seed 503 follows a different war path, so the treasury differences are not a pure accounting effect. The Milestone variant starts mattering only after those buildings spread, but its 1¤ income would be exactly offset by 1¤ upkeep: paying 15¤ to build one would have no lasting economic return under the current rules. The existing AI would still buy it because its peace-project check accepts income equal to upkeep. Neither variant is ready for production. A useful redesign needs a retained player benefit, an AI purchase decision that values that benefit, and war/peace tests in both player roles before any rule change.
