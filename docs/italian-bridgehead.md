# Contested ports and Roman objectives

## AI decisions

When consolidating a victory, a lone Roman formation with a supplied land approach to hostile Rome can ask for a real reinforcement at a port bordering at least two hostile land territories. This applies to either Roman faction. The usual approach requirements include 3,000 troops and morale of 50. The additional order requires fewer than 8,000 troops, at least 6,000 manpower and loyalty of 35. A friendly detachment already there or marching in suppresses the request.

The forecast includes every outstanding levy and the new 3,000. After paying 24 treasury and 6 grain, the commander sets aside a further 24 treasury and 12 grain. With projected losses the willingness to commit rises linearly from zero at six months of cover to certainty at twelve. A reproducible draw derived from campaign state and date leaves the combat random sequence untouched. Normal movement, reinforcement, loyalty and combat rules apply. No enemy orders or hidden headcounts enter this calculation.

A Roman court holding its rival's objective (Rome or Cisalpine Gaul) checks six months of upkeep and food before recruiting a permanent garrison. A sole idle defender with at least 3,000 men, 60% local supply and 12 national grain stays while a land neighbor belongs to its Roman rival and no replacement is present. A rebel roadblock alone does not pin this force. An incoming relief force still on the road cannot relieve it this month.

## Comparison

Inactive Parthia, Standard difficulty. JSON save round trip every sixth turn. The original list uses 120 months including time after settlement. The additional sample uses fifteen evenly spaced unsigned 32-bit starting values and stops at settlement or month 120. Its totals are not directly comparable to full ten-year totals.

| Measure | Previous 720587f1 | Revised | Additional starts |
| --- | ---: | ---: | ---: |
| Caesarian wins | 1 | 6 | 7 |
| Senate wins | 14 | 9 | 8 |
| Caesarian debt months | 117 | 87 | 80 |
| Caesarian shortage months | 25 | 25 | 18 |
| Caesar reached zero stability | 3 | 2 | 2 |
| Senate embarked army months | 8 | 10 | 4 |
| Caesar embarked army months | 0 | 0 | 0 |
| Caesarian months with multiple reinforcement orders | 5 | 10 | 11 |
| Caesarian orders-at-risk months | 11 | 20 | 19 |

The last row counts end-of-month observations where adding all pending troops to payroll at current rates would push the treasury below zero within six months. Other spending and losses can change the forecast after orders are issued. More exposed orders are a cost of the new strategy. An earlier trial produced 336 debt months and 54 shortages and was discarded.

All Caesarian wins in both final samples came in month 23. December is the existing annual AI settlement review. The seed 503 replay ended by settlement. Choosing more varied negotiation opportunities and validating later war paths remain open. These starts do not establish human win rates.

## Reproduction

- `node tools/muster-budget-cohort.mjs 120 --long`
- `node tools/muster-budget-cohort.mjs 120 --fresh`
- `node --test test/italian-bridgehead.test.js`
- `node tools/relay-browser.mjs --bridgehead` runs seed 503 through ten months, a language switch and four reloads. At Ariminum 6,002 veterans receive 3,000 men before an 8,800-man counterattack. In month 8 the surviving column enters Rome. It defends the city in month 10.
- The previous seed 503 retreat, regroup and evacuation checks now use 2027, a natural opening in which the levy is declined. The month-22 cash check changes from 29 to 25 and the month-19 defense from 3,731 to 3,729. The naval and army behavior assertions remain in place.
- `node tools/relay-browser.mjs --berth` now isolates the old evacuation by withholding 16,000 manpower for month 3 only in its seed 4109 fixture. The ordinary seed 4109 campaign makes the additional muster. No normal game receives this adjustment.
