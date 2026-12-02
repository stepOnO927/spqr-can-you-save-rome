# Late-peace AI milestone purchasing — 2 December 2026

The previous 240-month trials showed that adding upkeep to every Milestone would erase its only continuing financial return, while the AI would still buy it. This revision leaves the player's building, cost, benefit and old saves intact. AI courts now stop buying new Milestones when their projected monthly net is already at least 25¤. They may resume if their budget later falls below that level. Other construction remains available.

I replayed the **same current-code baseline** and candidate with Parthia as an observing player, seeds 29, 503 and 2027, for 240 months. Each run passed through a save-upgrade round trip every 24 months. The baseline was `HEAD:engine.js` loaded in a temporary sibling module; it was removed after the comparison. The prior upkeep-variant document used an earlier code state and is not directly comparable to these numbers.

| Seed | Rule | Month-120 Senate treasury | Month-240 treasury | Month-240 net/month | Month-240 land | Workshops / Milestones |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 29 | Baseline | 2,262¤ | 14,955¤ | 152¤ | 101 | 100 / 49 |
| 29 | Budget-aware AI | 2,262¤ | 12,522¤ | 105¤ | 101 | 100 / 0 |
| 503 | Baseline | 2,059¤ | 7,497¤ | 74¤ | 50 | 50 / 50 |
| 503 | Budget-aware AI | 2,059¤ | 4,196¤ | 26¤ | 50 | 50 / 4 |
| 2027 | Baseline | 2,746¤ | 15,420¤ | 161¤ | 101 | 100 / 52 |
| 2027 | Budget-aware AI | 2,746¤ | 12,118¤ | 110¤ | 101 | 100 / 0 |

All three pairs had the same month-120 treasury, month-240 land, food and stability. One controlled peaceful-court scenario also checks that AI buys a Milestone with a 18¤ monthly margin, skips it with 28¤, and can still start another construction project. The development suite passes 136 tests.

This reduces repetitive passive income but does not solve long peace: Workshop income and other sources still produce large surpluses in two of three samples. The 25¤ threshold is a game design choice, not a historical rate. Player-role war pacing, more seeds, and meaningful postwar spending remain open before calling the economy balanced.
