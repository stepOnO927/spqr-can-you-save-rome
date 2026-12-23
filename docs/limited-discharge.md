# Emergency discharge and the last field army

The budget panel offers a smaller wartime discharge to an army above 4,000 men. This is a game balance choice. It releases up to 1,500 and leaves at least 4,000 at the time of the order. Subsequent battles and attrition can bring it below that number. The larger order still releases up to 3,000 and leaves at least 1,500. The two orders share a single dated receipt per month. Either returns 75% rounded down to manpower and no immediate cash. The panel shows the payroll change and the projected balance before confirmation.

The normal rules still require debt, stability below 45, an active war, friendly ground and an idle formation without enemy contact. The AI can consider the smaller order for its only surviving field army only after at least two consecutive settlements at −100 with an ongoing deficit. The next settlement risks desertion. The smaller discharge must bring the recurring budget to break-even or better. This excludes designated garrisons, coastal relief duties, a holding stance and a battle here this month. The existing three-month AI interval remains in effect.

## Checks

- `node --test test/limited-discharge.test.js test/ai-emergency-release.test.js test/civic-relief.test.js` checks the field floor, current orders, combat, the budget, both sizes sharing the monthly receipt and save migration.
- `node tools/idle-fleet-budget-browser-smoke.mjs --limited` imports a controlled Caesarian crisis in the government panel and atlas. It checks cancel and confirmation at 1440 pixels in English and 390 in Chinese. The expected balance is −13, then −12 after a 1,500-man discharge returning 1,125, then −4 after separately laying up the Adriatic squadron.
- `node tools/muster-budget-cohort.mjs 120 --long` uses fifteen Standard starts with inactive Parthia and reloads every six months. The comparison engine is 5c66b11c. Observation continues after the settlement.

## Why the AI waits

An experimental rule allowed the AI to reduce its last army when the order would restore a positive balance. In fifteen ten-year runs this brought debt from 117 to 90 months and reduced the number of stability collapses from three to two. Both changed campaigns also ended in much earlier Caesarian defeats. That version was discarded.

| Seed | Settlement month before | Experimental | Final |
| --- | ---: | ---: | ---: |
| 4109 | 79 | 69 | 79 |
| 12345 | 98 | 74 | 98 |

In 4109 the experimental cut left only 4,097 men at month 62. In 12345 there were two cuts, at months 55 and 68. In both cases the earlier end to campaigning limits what debt totals alone can tell us. The cohort tool now reports the first settlement month even when observing through year ten. Reproduce individual cases with `node tools/muster-budget-cohort.mjs 120 4109` and `node tools/muster-budget-cohort.mjs 120 12345`.

The final fifteen-run summaries match the prior engine for both factions. Caesar recorded 117 debt months, 25 shortages and three stability collapses. The Senate won fourteen times. The emergency AI condition is verified by a controlled deficit test. The ordinary sample supplies no evidence of a better win rate or a reduction in debt.
