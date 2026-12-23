# Paying for the voyage home

After a port falls the displaced reserve can spend several months on active pay. A reaction to an alert or a newly captured frontier could spend the last 24 treasury on 3,000 more men in the middle of that voyage. A command of at least 3,000 now checks whether cash after that order covers the projected deficit until the first paid returning fleet can dock. The budget includes pending reinforcements. It counts sailing time at the actual fleet speed and one paid docking turn. A ship already in its destination zone, a smaller detachment and an unheld position retain immediate relief options. This forecast cannot anticipate subsequent captures, losses or new contracts.

## Matched replay

Start Parthia with seed 12345 and reload every sixth month. Both versions enter month 48 with 31 treasury and a four-step return to Narbo. Compare with a6ed6b96.

| Month | Previous treasury | Revised treasury |
| --- | ---: | ---: |
| 49 | 0 | 24 |
| 50 | -9 | 18 |
| 51 | -11 | 12 |
| 52 | -20 | 6 |
| 53 | -28 | 1 |

The new decision leaves 4,996 men at the recent victory at month 49. The squadron lays up at Narbo in month 53. Through month 64 both wars remain open. Caesar has three months of debt instead of eighteen. The Senate wins both runs, in month 83 instead of 98. An earlier loss affects the later totals, so compare the common wartime window too.

A trial surcharge increased debt months in seed 402 from 28 to 30 through month 64. A separate three-month hold after municipal contributions pushed seed 12345 to 19 debt months over that period. Neither trial shipped.

## Verification

- `node --test test/return-payroll.test.js` checks the 93/94 treasury threshold, pending reinforcements, immediate relief and annual limits.
- `node tools/fiscal-calendar-browser.mjs --return` imports month 48 of the natural run, advances five months, reloads and changes language on the way, then checks the treasury and reserve berth.
- `node tools/fiscal-calendar-browser.mjs` uses a controlled December 1 BCE campaign to call for money and provisions. After the January 1 CE tick and reload both must still have eleven months remaining. Existing saves retain their original timestamps.
- `node tools/muster-budget-cohort.mjs 120 --long` compares fifteen ten-year observer campaigns.

Across the fifteen runs, only seed 12345 changed in the collected metrics. Its ten-year debt count fell from 35 to 8 and minimum stability rose from 0 to 45. Total Caesarian debt months fell from 78 to 51. Seed 402 still hits zero stability. The six Caesarian victories still resolve in month 22. No Caesarian embarkation was observed in the monthly snapshots.
