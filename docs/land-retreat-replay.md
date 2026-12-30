# Land retreat and Caesarian defense

At Ariminum, a cut-off garrison of 6,000 previously moved 2,428 men across the Adriatic to Iader without boarding a ship. A joint assault from Ravenna and Bononia also sent both columns to Ravenna after defeat. The new [battle cases](../test/routed-columns.test.js) check these outcomes, an overrun with no additional rout losses, a lost approach and the saved bilingual review. An embarked army still follows its transport. A solo attack still permits rallying in an adjacent friendly land sector.

Across the [prior 21 records](dispatch-replays.md), the only changed summary field was the Senate defensive treasury (834 to 832). No end dates or outcomes changed. These summary fields cannot establish identical turn-by-turn play.

## Matched reserve orders

Run `node tools/phase-xii-campaign-audit.mjs SEED` with SPQR_DIAGNOSE_RETREATS=1 for each seed below. Repeat with SPQR_RALLY_RESERVE=1, placing the Adriatic fleet in reserve before turn one. Both routes issue no attacks. The defensive route orders holds and recruits nobody. The low-recruitment route attempts a levy every twelve months and gives no hold orders. The shared harness reloads every six months. Supply counts refer to defense battles below half effective supply. Isolation counts battles with additional losses from a cut retreat. Meeting engagements are excluded.

| Seed | Orders | Prepared / defenses | Low supply | Isolation | Normal end month and cause | Reserve end month and cause |
| --- | --- | --- | --- | --- | --- | --- |
| 49049 | defensive | 6 / 6 | 1 | 0 | 24 field-collapse | 25 territorial-rout |
| 49049 | low-recruitment | 0 / 6 | 0 | 0 | 19 field-collapse | 19 field-collapse |
| 29 | defensive | 5 / 5 | 1 | 0 | 22 territorial-rout | 22 territorial-rout |
| 29 | low-recruitment | 0 / 4 | 1 | 0 | 13 field-collapse | 18 field-collapse |
| 91 | defensive | 6 / 6 | 1 | 0 | 23 field-collapse | 28 territorial-rout |
| 91 | low-recruitment | 0 / 3 | 0 | 0 | 19 field-collapse | 19 field-collapse |
| 12345 | defensive | 4 / 4 | 0 | 0 | 21 field-collapse | 22 territorial-rout |
| 12345 | low-recruitment | 0 / 7 | 1 | 0 | 13 field-collapse | 17 field-collapse |
| 2027 | defensive | 4 / 4 | 0 | 0 | 20 field-collapse | 22 territorial-rout |
| 2027 | low-recruitment | 0 / 6 | 1 | 1 | 24 territorial-rout | 29 territorial-rout |
| 1 | defensive | 5 / 5 | 1 | 0 | 21 territorial-rout | 21 territorial-rout |
| 1 | low-recruitment | 0 / 3 | 0 | 0 | 19 field-collapse | 19 field-collapse |

All 30 stationary defenses under hold orders had recorded preparation. In the default hold case, the field force reached zero while the treasury had 18 of the 24 needed to raise a replacement. Reserves delayed defeat by one month, until territorial rout. In total, seven of twelve paired commands lasted longer and none won. Fleet savings alone did not secure the front. The mobile no-levy command reached month 36 on seed 49049. These are different strategic choices, not evidence of one compulsory opening.

The first trial also forced solo attackers back onto their approach. It changed eight existing scouting, garrison and settlement tests. Keeping a legal solo rally while separating joint columns restored those scenarios. All 1,414 rules, the real atlas loss replay and the preview build passed.
