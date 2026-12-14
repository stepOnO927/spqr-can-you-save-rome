# Standard Caesar long-war comparison and Rome recapture

## Player-commanded comparison

Three actual-interface campaigns used future random seed 424242, the same opening tempo and Italian link-up orders. The treasury-first variants paid for three workshops; the food-first variant studied Water Management and paid for three irrigation works. The Adriatic reserve choice was also varied. Subsequent random draws can diverge as orders diverge, so these are policy routes, not isolated balance coefficients.

| Route | Month 12 treasury / food | Result | Final position |
| --- | ---: | --- | --- |
| Three workshops, fleet active | -29 / 25 | Defeat, month 45 | Rome Senate, Caesar 6 territories, treasury -100, food -79 |
| Three workshops, Adriatic fleet reserved | 61 / 23 | Defeat, month 49 | Rome Senate, Caesar 1 territory, treasury -99, food -100 |
| Three irrigation works, Adriatic fleet reserved | 8 / 53 | Still active at month 72; player ended the campaign | Rome Caesar, 7 territories, treasury -100, food -23 |

The reserved fleet saved about eight monthly upkeep while sheltered, but it did not make the workshop route self-sustaining. Irrigation changed the opening food forecast from roughly -2 to +4 per month at month 12; it cost treasury and did not prevent an eventual -100 cash balance. The third route remained alive because Caesar retained Rome with depleted, low-morale field troops. Formal voluntary ending and the resulting Legacy reward occurred only after the player's choice. The browser route exercised English and Chinese screens, the 390-pixel layout, save reloads, dated reports, a final-save reimport and one-time Laurel Coin payment.

## Reproduced AI weakness

The saved month-60 food-first state has Caesar holding Rome with 8,374 soldiers at 20 morale and the Senate holding neighboring Ostia with two 2,458-man units. The Senate has 122 treasury, 475 food, 178,970 manpower and a projected national surplus of 24 treasury and 30 food per month. Its local Rome scout report, observed five months earlier, estimates 4,000–14,000 defenders. The ordinary AI recruitment rule compares *national* field strength to its faction-wide enemy estimate. Its distant armies make that total look adequate, so it leaves the Ostia front outnumbered despite a funded, informed path to building a local reserve. It correctly declines a speculative attack; the missing decision was paid local reinforcement.

On every fourth month, when the Senate owns a land approach to Caesar-held Rome, has a numerical local report no more than five months old, enough money, food, manpower and a positive budget runway, it may pay the ordinary reinforcement cost to strengthen its largest local front. The decision uses its own report, public ownership and its own soldiers. It does not inspect Caesar's hidden army roster or guarantee combat success. Existing `requestReinforcements` timing, food, loyalty and upkeep costs apply. An unknown, stale or nonnumeric report, a poor treasury or a concluded civil war do not trigger the new decision.

A replay from the saved month-48 state with no further Caesar orders gave the Senate two paid Ostia reinforcements. It attacked only after the local army grew, retook Rome at month 65 and reached the existing formal Senate victory rule. The full actual-interface replay with the original Caesar policy also reached a formal Senate victory in month 65: Caesar had 10 territories, -100 treasury, -1 food, no surviving field troops and nine recorded battles. The defeat screen explained that winning seven battles had not met the territorial and field-force objectives. This is one seed and one player path; it does not establish universal strategic balance.

## Verification and remaining work

The targeted intelligence regression covers dated report, unknown report, stale report, poor treasury and peacetime branches. The full `npm test` suite passed 922/922. The actual-interface route finished at month 65, checked English and Simplified Chinese at desktop and 390-pixel mobile width, saved/reloaded during play, imported its final save, and verified that the 685 earned Laurel Coins were paid only once. Its Veteran Camp debrief persisted after reload; no page errors or missing assets were recorded. Local evidence is in `outputs/caesar-active-browser-fleet-recovery-seed424242-food-reserve-recapture/`; the run can be repeated with `tools/caesar-active-browser-play.mjs` using seed 424242 and the food, reserve, north defense, Italian link-up, eastern corridor, visible front, fleet recovery and Rome garrison switches. Long-war balance for both Roman factions, varied seeds, sustained player choices and historical/geographic map art remain open.
