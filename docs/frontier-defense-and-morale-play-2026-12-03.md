# Frontier defense and army morale — 3 December 2026

A controlled battle using the historical grand-campaign opening confirmed that equipped Prepared Border Defense changes Caesarian defensive power by approximately +9% and Caesarian attacking power by approximately −2%, with the same opposing armies and random draw. The catalog's listed tradeoff reaches the real battle calculation. It does not promise a favorable overall campaign outcome.

Five actual atlas-interface Caesar routes on Standard difficulty used the same opening and player-visible orders. The choices change later AI decisions and random draws, so the end dates cannot be treated as an isolated win-rate estimate.

| Route | Months | End | Main evidence |
| --- | ---: | --- | --- |
| No idea, initial land orders | 62 | Defeat | Food and treasury reached −100; 22 battles. |
| Prepared Border Defense, paid research and adoption | 49 | Defeat | The idea activated by month 6; 23 battles; early extra cost and lower attack accompanied a faster fiscal collapse. |
| Initial fleet reserve, otherwise the first route | 37 | Defeat | Idle navy upkeep fell from 10 to 2¤/month while both harbors held; food still collapsed and a lost harbor put the escaped fleet back on full upkeep. |
| Fleet reserve and three irrigation projects | 72 | Voluntary end | Food recovered to 129, but treasury stayed at −100, morale reached 20 and the surviving field army had little ability to counterattack. |
| Adaptive western defense, three Workshops, three irrigation projects, tax changes, fleet return/re-reserve | 72 | Defeat | 79 actual player actions, including 11 attacks, six scouting orders and four fleet returns; Roma changed hands, food ended at 133, treasury at −100 and the last army had only 18% local route supply. |

In the last route, a victory raised XIII Legion morale from 96 to 103. The battle aftermath applied a +7 reward with a lower bound but no upper bound. Both attacker and defender victory rewards now cap at 100. Loading a previous save caps live army morale above 100 while retaining its dated battle report. This matters mechanically because morale contributes to later combat power, not just the displayed label.

Verification: paired real-battle tests check both +9% defense and −2% attack, victory caps for either side, and old-save normalization. The English 1440-pixel atlas and Chinese 390-pixel atlas both loaded an over-cap save, showed 100 and saved 100, with no page or asset errors. The full project suite passed 799/799 tests. The five long browser runs had no page or asset errors and exercised reconnaissance, combat, construction, fleet reserve and return, settlement choices, reports, endings and once-only Legacy claims.

The next balance pass needs responsive field orders after taking Roma, preservation of tax-producing rear territory, and a way to avoid the debt-morale trap without granting an automatic victory. The combined route shows that curing food alone is insufficient. No difficulty or economic rule was changed on these five correlated routes.
