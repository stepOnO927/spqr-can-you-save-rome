# Fifteen-seed late-peace cohort — 2 December 2026

The prior budget trials used three hand-picked seeds. This diagnostic used those three plus twelve widely spaced seeds, with Parthia as a non-commanding player. Both Roman courts used their normal AI. Each campaign ran 240 months, with a JSON save-upgrade round trip every 24 months. `tools/late-peace-cohort-audit.mjs` reproduces the fifteen-seed cohort by default. The numeric trace is in the ignored local output `outputs/late-peace-cohort-2026-12-02.jsonl`.

| Seed | Civil-war winner | Senate land | Senate treasury, month 240 | Projected monthly net | Senate Workshops | Senate wars at month 240 |
| ---: | --- | ---: | ---: | ---: | ---: | --- |
| 29 | Senate | 101 | 12,650¤ | +108¤ | 100 | Mauretania |
| 503 | Caesar | 50 | 4,181¤ | +26¤ | 50 | Egypt |
| 2027 | Senate | 101 | 12,539¤ | +110¤ | 100 | Mauretania |
| 2654435761 | Senate | 101 | 12,666¤ | +108¤ | 100 | Parthia |
| 1013904226 | Caesar | 58 | 5,561¤ | +40¤ | 58 | Parthia |
| 3668339987 | Senate | 96 | 10,608¤ | +93¤ | 95 | Mauretania |
| 2027808452 | Senate | 101 | 12,366¤ | +107¤ | 100 | none |
| 387276917 | Caesar | 59 | 7,370¤ | +46¤ | 59 | Parthia |
| 3041712678 | Senate | 101 | 12,465¤ | +106¤ | 100 | Mauretania |
| 1401181143 | Caesar | 50 | 4,641¤ | +21¤ | 50 | Egypt |
| 4055616904 | Senate | 101 | 12,627¤ | +107¤ | 100 | Mauretania |
| 2415085369 | Caesar | 59 | 6,233¤ | +42¤ | 59 | Parthia |
| 774553834 | Caesar | 51 | 5,268¤ | +28¤ | 51 | Egypt |
| 3428989595 | Caesar | 58 | 6,094¤ | +45¤ | 58 | Parthia |
| 1788458060 | Caesar | 61 | 5,305¤ | +43¤ | 61 | Parthia |

All seven Senate-victory campaigns accumulated more than 10,000¤; the eight Caesar-victory campaigns left the smaller Senate at 4,181–7,370¤. This is a conditional pattern in fifteen deterministic AI games, not a human win-rate or a population estimate. Several foreign wars were still formally active at month 240, but the sampled budgets did not establish sustained fighting. Parthia was the player observer in some of those wars and received no orders.

A separate rerun of seed 29 exposed the current monthly budget components. At month 60 the Senate held 83 sites, had 13 Workshops, 156¤ in its treasury, and projected +36¤/month. At month 240 it held 101 sites, had 100 Workshops, 12,650¤ in the treasury, and projected +108¤/month: tax about 78¤, army upkeep about 15¤, building gross income 305¤, building upkeep 208¤, and fleet upkeep 25¤, with other smaller items. Its 100 Workshops individually provide 2¤ gross income and cost 1¤ upkeep, therefore their combined net 100¤ is almost the entire +108¤ projected surplus. Removing them from this one snapshot would leave roughly +8¤, but that is **not** a replayed balance outcome: construction spending, AI investment choices, other buildings and later wars would differ.

The next production change must give the player a truthful investment quote and preserve early solvency. Adding 1¤ upkeep to every Workshop was previously shown to sharply cut month-120 reserves. A cap on AI purchases introduced too late did not alter two prior long-run paths. A potential diminishing-return rule therefore needs a paired full-campaign trial, old-save checks, clear bilingual display of realized income, and player-role wartime trials before adoption. No economy rule changed in this audit.
