# Understrength withdrawal and debt replay

The previous AI ignored a friendly exit for detachments below 1,200 when both positions had zero adjacent wartime threats. In the controlled XIII scenario a 900-man unit stayed at t034 on transferred land with supply 0.18 while 1,600 men could withdraw to t040 with full supply. The smaller force can now use the same strategic retreat if the friendly land destination has supply of at least 0.5 and no greater threat count. The normal morale cost and monthly lock apply. Run `node --test test/operational-retreat.test.js` for the paired attrition check, reload and no-exit control.

## Rechecking the five earlier low-stability cases

Parthia observed the two Roman commands. Each campaign ran 120 ticks with a JSON save and upgrade every six months, using the setup in tools/muster-budget-cohort.mjs with --long. All five went to the Senate. Before (30a8005b) and after the withdrawal change, the monthly observations matched for Caesarian stability, treasury, projected net, food, budget stability, territory count, field unit IDs, strengths, regions and stances, unpaid months and the Roman winner.

| Seed | Months in debt | Months at zero stability | Final stability |
| --- | ---: | ---: | ---: |
| 2433814801 | 58 | 41 | 23 |
| 3865470566 | 53 | 38 | 24 |
| 536870912 | 0 | 0 | 84 |
| 1252698794 | 30 | 12 | 9 |
| 2684354560 | 90 | 73 | 2 |

The historical [quarterly sale](quarterly-sale.md) figures no longer describe the current branch. In the last run, Metellinum was isolated by month 60. All three neighboring sites belonged to the Senate. The last army there fell from 1,500 to 36 by month 120. There was no legal friendly exit. The four long debt episodes remain a balance concern.
