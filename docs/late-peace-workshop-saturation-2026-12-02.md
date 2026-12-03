# Late-peace Workshop market saturation — 2 December 2026

The fifteen-seed observer audit found that 100 Workshops produced about 100¤ of a large Senate court's +108¤ projected monthly surplus at month 240. This change keeps the first 30 owned Workshops at their previous +2¤ gross income and 1¤ upkeep. Each additional Workshop has +1¤ realized gross income and 1¤ upkeep. The rule applies to every faction, including preexisting saves and captured Workshops; it adds no save field. It represents limited national demand for more craft output, **not** a measured ancient Roman price or productivity curve. Construction still costs resources and time, so a 31st Workshop has no recurring treasury return. The AI stops buying new Workshops once its built and queued total reaches 30. The player can still build one deliberately.

The construction reference states gross income, upkeep, built and queued national counts, and the expected return of the next Workshop. The budget shows the gross buildings line and a separate market-saturation deduction, so its total matches the actual monthly budget. English and Simplified Chinese versions were checked on the main campaign and grand atlas at 1440 and 390 pixels. During that check, the phone construction row was too compressed and the atlas text contrast was poor; the row now stacks and the darker panel uses readable text. Four browser routes passed with no page or missing-asset errors. A paid 31st Workshop was constructed through a save upgrade in a rule test: it charged its build cost and added zero projected monthly net; existing 29/30/31 Workshop states and both budget labels passed.

The paired audit replayed the same fifteen seeds under the old and new rule. Parthia was the non-commanding player; the Senate and Caesar ran normal AI. Each run lasted 240 months, with a JSON save-upgrade round trip every 24 months. The `tools/late-peace-cohort-audit.mjs` script now accepts `--from`, `--count` and `--months` to reproduce subsets. Treasury below is the Senate's at month 240.

| Seed | Old result | New result at 240 months | Senate land, old→new | Treasury, old→new | New monthly net | New Workshops |
| ---: | --- | --- | ---: | ---: | ---: | ---: |
| 29 | Senate | Senate | 101→101 | 12,650→3,355¤ | +40¤ | 30 |
| 503 | Caesar | Caesar | 50→50 | 4,181→1,982¤ | +25¤ | 30 |
| 2027 | Senate | Senate | 101→101 | 12,539→3,362¤ | +37¤ | 30 |
| 2654435761 | Senate | Senate | 101→101 | 12,666→3,164¤ | +41¤ | 30 |
| 1013904226 | Caesar | Caesar | 58→58 | 5,561→2,008¤ | +25¤ | 30 |
| 3668339987 | Senate | Senate | 96→96 | 10,608→2,089¤ | +31¤ | 30 |
| 2027808452 | Senate | Senate | 101→101 | 12,366→3,184¤ | +40¤ | 30 |
| 387276917 | Caesar | Caesar | 59→59 | 7,370→2,992¤ | +26¤ | 30 |
| 3041712678 | Senate | Senate | 101→101 | 12,465→3,332¤ | +40¤ | 30 |
| 1401181143 | Caesar | Ongoing | 50→49 | 4,641→1,673¤ | +26¤ | 30 |
| 4055616904 | Senate | Senate | 101→101 | 12,627→3,288¤ | +40¤ | 30 |
| 2415085369 | Caesar | Caesar | 59→59 | 6,233→2,103¤ | +25¤ | 30 |
| 774553834 | Caesar | Caesar | 51→51 | 5,268→2,428¤ | +28¤ | 30 |
| 3428989595 | Caesar | Caesar | 58→58 | 6,094→2,287¤ | +25¤ | 30 |
| 1788458060 | Caesar | Caesar | 61→61 | 5,305→1,549¤ | +26¤ | 30 |

Fourteen results and Senate territory counts matched at month 240. Seed 1401181143 still had an active civil war then; extending the changed run to month 300 produced a Caesar victory, with 38 Senate territories, 1,807¤ and +1¤/month. The change delayed that settlement by less than 60 months. New month-240 Senate reserves ranged from 1,549¤ to 3,362¤ instead of 4,181¤ to 12,666¤. All remained solvent and had a positive projected monthly balance at that checkpoint. These are deterministic AI observer campaigns, not player win rates or evidence of sustained late combat.

A separate 120-month requested Caesar browser route ended in defeat after 62 months: 25 player orders, 22 battles, 0 Workshops, 0 browser or asset errors, and one defeat debrief with a single achievement payout. Caesar had 4¤ treasury and −19¤/month by the first July checkpoint. Because the new rule never activated on this route, it cannot fix the early Caesar treasury/food collapse observed in other active routes. The remaining balance task is varied player-directed war campaigns and a useful noncash role for late Workshops or Milestones, not another unconditional income boost.
