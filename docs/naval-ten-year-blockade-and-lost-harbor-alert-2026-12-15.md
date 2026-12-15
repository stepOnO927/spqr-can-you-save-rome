# Ten-year naval policy and lost-harbor alert — 15 December 2026

The current independent branch was observed for fifteen 120-month ordinary-resource futures with both Roman courts run by the normal AI and Parthia as the nominal player (`tools/natural-naval-contact-cohort.mjs`). Fourteen civil wars ended after 22 months; seed 101 lasted 34 months. No active enemy warship fleets shared a sea zone during their war and no warship battles occurred. Thirteen Caesarian combat squadrons spent all 120 sampled months in reserve; the other two had 37 and 1 active fleet-months. This measures those AI policies, not whether a player can create a naval encounter.

The same branch was then played for 120 months as Standard Senate in three seeds, with the player choosing a blockade of Caesar's Cisalpine harbor when its squadron was repaired, supplied and in port. Weather, enemy choices, combat, land war and save upgrades every 12 months used the normal simulation. A matched Senate player path with the same seed and no naval orders was run alongside each. The active policy also ordered a return after a harbor loss and laid up a transport-only fleet after docking, as a player would need to do.

| Seed | Active blockade sorties / actual blockaded months | Active fleet battles | No-order fleet battles | Active return / lay-up orders |
| --- | ---: | ---: | ---: | ---: |
| 29 | 5 / 41 | 2 | 0 | 0 / 0 |
| 503 | 3 / 15 | 3 | 0 | 1 / 2 |
| 2027 | 3 / 16 | 3 | 0 | 1 / 2 |

The three matched paths remained at war after month 120. This shows that a player can force genuine, costly encounters under ordinary resources; it does not make the AI's rare self-initiated warship battles a solved design issue. Different naval choices changed later combat and territory history, so the resulting treasury differences cannot be attributed solely to blockade revenue or expense. Longer adaptive land-and-sea campaigns and broader naval AI balance remain open.

The first ten-year replay stopped at seed 503, month 91 because its observer asserted that a low-supply fleet must have a return order. The trace instead showed a meaningful player decision: its friendly harbor fell in month 81, its transport-only remnant sailed offshore, and the observer took no further action. Multiple friendly ports were reachable. The game already produced a transient loss message, but had no dated naval report or Chronicle notification for this costly event. The player now receives one dated, bilingual major Chronicle notification and one naval report showing the lost port, old and new monthly upkeep, and the return/lay-up option. Enemy harbor losses create no player record. Save reload and repeated simulation do not duplicate the alert.

Verification: all 929 rules pass, including 199 naval rules and the new friendly/enemy visibility and save test. A real 390 px browser campaign advanced the loss, inspected English and Chinese Chronicle copy, refreshed the saved campaign, and found one event, one naval report and no page or local-asset errors. Reproduce the paired routes with `SPQR_BLOCKADE_MONTHS=120` and `SPQR_BLOCKADE_POLICY=blockade` or `none` on `tools/player-naval-blockade-campaign.mjs`.
