# Isolated-front recovery contrast — 13 December 2026

The previous 240-month Senate replay ended with three undersupplied armies around Lutetia. This follow-up holds the seed (503), Standard difficulty, five paid coercive ideas, cautious dual-front policy, naval orders, economic investment and six save upgrades constant. Only the script's military response to an isolated army differs. The breakout trigger uses a dated, still fallible scout estimate, the player's own men and supply, and the normal combat simulation. It never reads the true opposing force.

| Command policy | Regions at month 240 | Treasury | Remaining field soldiers | Battles | Scouts | Reinforcements | Attack orders |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Existing cautious route | 66 | 634 | 31,859 | 15 | 265 | 98 | 53 |
| Attack a reported small opponent when stranded | 67 | 523 | 33,824 | 21 | 274 | 100 | 83 |
| Same limited breakout, but refuse reinforcements below 50% supply | 68 | 7,581 | 5,421 | 16 | 138 | 3 | 62 |

The extra breakout option produced six more battles and 30 breakout orders but did not end the cycle of low-supply recruitment. Forbidding further recruitment saved treasury yet left almost all of the former field force gone by month 240. Neither is a sound automatic strategy. The 7,581 treasury balance in the last route mainly reflects the script no longer spending on replacements and constructing only two buildings; it does not by itself justify an economy rule change.

The actual supply rules explain why: an army outside a connected land supply source can fall to 18% local supply, then lose 6% of men and 5 morale each month while isolated. A paid, stocked local granary or depot could become a new source, but the compared script never researches, constructs or stocks one at this frontier. A future controlled recovery route should try that full paid path and a route back to a supplied position before changing recruitment or combat rules.

The immediate player-facing repair is an exact conditional forecast in the pre-battle reinforcement review. In a controlled 6,700-man force at 18% supply, adding 3,000 men gives a projected 582-man loss and up to 5 morale loss during the arrival month if conditions remain unchanged. A real monthly tick produced 9,118 soldiers (6,700 + 3,000 − 582), and the bilingual atlas screen shows the same estimate. The reinforcement quote appears only when the army is on owned land; a hostile site's private loyalty is never used for it. The enemy estimate remains uncertain. The forecast is conditional because other monthly events can change food, ownership and supply before the supply settlement.

Reproduce with `tools/senate-adaptive-play.mjs` using `SPQR_SENATE_SEED=503`, `SPQR_SENATE_MONTHS=240`, `SPQR_SENATE_FRONT=dual`, `SPQR_SENATE_INVEST=1`, `SPQR_SENATE_NAVAL=1`, `SPQR_SENATE_POLICY=coercive`, and the `SPQR_SENATE_RECOVERY` / `SPQR_SENATE_CONSERVE` switches shown in the table (0/0, 1/0, 1/1). The control and bilingual UI checks are in `test/reconnaissance.test.js` and `tools/isolated-reinforcement-browser-smoke.mjs`.
