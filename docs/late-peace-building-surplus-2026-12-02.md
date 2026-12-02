# Late-peace building surplus diagnosis — 2 December 2026

The current 360-month AI-observer diagnostic used Parthia as the non-commanding player, seed 29, with no player orders and a save-upgrade round trip every 24 months. The Senate survived with 57 territories. Its treasury grew from 378¤ at month 60 to 22,033¤ at month 360, while current projected income reached 94¤ per month. This is one long run, not a human economy or a balanced seed distribution.

| Month | Senate treasury | Projected net/month | Workshops | Milestones | Roads | Ports |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 60 | 378 | 51 | 32 | 0 | 4 | 1 |
| 120 | 2,469 | 67 | 57 | 0 | 39 | 1 |
| 180 | 5,504 | 94 | 57 | 38 | 57 | 6 |
| 240 | 10,476 | 104 | 57 | 57 | 57 | 32 |
| 360 | 22,033 | 94 | 57 | 57 | 57 | 32 |

At month 360 the budget reports about 52.7¤ ordinary tax, 305¤ building income, 197¤ building upkeep, 37¤ naval upkeep, 15¤ idea upkeep and 10¤ extra idea-slot administration, plus other small items. Each workshop contributes 2¤ income and 1¤ upkeep; each milestone contributes 1¤ income and no upkeep. With 57 of each, they add 114¤ per month after their own upkeep. Their 18¤/15¤ construction prices are recovered quickly in a long peaceful run.

A **snapshot-only** counterfactual removed these buildings from the same saved state and recalculated the budget. It did not replay AI choices or account for previously spent construction costs:

| Month | Current net | Without workshops | Without milestones | Without either |
| ---: | ---: | ---: | ---: | ---: |
| 60 | 51 | 19 | 51 | 19 |
| 120 | 67 | 10 | 67 | 10 |
| 180 | 94 | 37 | 56 | −1 |
| 240 | 104 | 47 | 47 | −10 |
| 360 | 94 | 37 | 37 | −20 |

The surplus is therefore linked to repeatable infrastructure returns, but simply removing both returns would turn the late budget negative. No production economy rule changed in this audit. Before adjusting the rules, run paired whole-campaign scenarios with an explicit fiscal design, inspect wartime solvency, AI construction decisions and player-facing quotes, and test more seeds. The player also needs meaningful postwar uses for a large treasury; this run by itself cannot choose that design.
