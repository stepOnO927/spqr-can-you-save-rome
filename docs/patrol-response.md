# Responding to a naval sighting

Phase XVIII §17 asks naval commanders to act on limited intelligence, protect shipping and avoid battles when the reports suggest excessive danger.

The AI issues orders after movement. A new order therefore needs at least one future sailing turn while the report is still usable. The existing pursuit limit is two months. At the start of the next turn, a fleet can still use that month's movement. A report can stay visible for general caution after it is too old to plan a new interception.

A quiet patrol may respond to a reachable report. A local pirate threat, a waiting transport or a distressed trade route still matters. For coordinated interception, supporting fleets must reach the reported zone on the same turn. The slowest ship sets squadron speed. A corrected report is checked again before sailing, using friendly ships and the reported upper estimate. The AI does not inspect the enemy's actual location or hull count to make this decision.

## Reproduction

Run `node --test test/patrol-response.test.js test/naval.test.js`. Controlled cases change the hidden location while preserving the report, change report age and force estimates, add a slower transport, test the era boundary and compare a second patrol. A separate Senate opening uses regular resources, Standard difficulty and seed 211. After the same first month and reload, returning to Epirus avoids the opening battle while an Adriatic patrol makes contact. This is one reproducible outcome.

## Ten-year comparisons

Run `node tools/natural-naval-contact-cohort.mjs --count=3 --months=120`. Parthia observes both Roman AIs. These runs reload every two years. The baseline is commit 62d39e69. The first change to patrol response and pursuit range gave identical output in all three runs. This does not demonstrate a general economic improvement.

| Seed | Naval battles across all factions | Senate treasury | Caesar treasury | Caesar war months | Caesar combat reserve months |
| --- | ---: | ---: | ---: | ---: | ---: |
| 29 | 2 | 766 | 45 | 10 | 110 |
| 503 | 2 | 1085 | 46 | 10 | 110 |
| 2027 | 5 | 1400 | 55 | 10 | 110 |

For the browser campaign set `SPQR_NAVAL_TEST_SEED=211` and `SPQR_NAVAL_MONTHS=120` and run `node tools/natural-multitheater-naval-browser-play.mjs`. Use `SPQR_NAVAL_POLICY=contest-late` for the original return to port after reconnaissance, or `contest-adriatic` for an explicit second-month patrol. The original run completed 120 months but failed its old battle expectation. The opposing fleet went into reserve and later operated in other waters. The second strategy retains the genuine battle check. Neither strategy changes the starting resources or the combat rules.

In the second 120-month browser run, the battle took place in March 49 BCE in the Adriatic. Caesar won. The Senate lost 186 sailors and withdrew with 31 hull damage. Caesar lost 96 sailors and took 16 hull damage. No ship sank. The game accepted 20 fleet orders. The planned return to italiaS was unavailable at months 32 and 52, and those attempts did not count as orders. The browser recorded 46 deliveries and 18 reports. Fleet states and report IDs matched after loads at months 24 and 60. The campaign was still active at month 120. This automated campaign does not cover a terminal result or manual play.
