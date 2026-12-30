# Routine reinforcement payroll

In the grand campaign a routine AI muster at an unalerted post with at least 3,000 men now needs enough money after paying 24 to cover three projected months of losses or the fleet's return, whichever is longer. The calculation includes pending reinforcements. Alerts, emergency recruitment, recent victories and new siege garrisons retain their own checks. The forecast is a decision rule. It does not lock up money or change player orders.

## Paired replay

[All 42 starts](routine-muster.csv) compare the engine from 73e7d0fd against baba6a95. Both use the same setup in tools/muster-budget-cohort.mjs, Parthia observing, 120 months maximum, JSON reload every six months and a stop at the observer's terminal result. Run `node tools/muster-budget-cohort.mjs 120 --long` at each revision, then repeat with --fresh and --extra separately. The three groups contain 15, 15 and 12 starts. These are repeated regression cases.

Both samples span 4,930 months. Caesar spent 148 months in debt, down from 286. His stability reached zero twice instead of four times. The Senate never entered debt. Caesar won 16 times in each sample. Seed 29 changed from unresolved to a Senate settlement in month 37. Three other starts changed recorded metrics. The six-month cash exposure check flagged 39 Caesarian months with reinforcement orders, down from 46. That check is longer than the new minimum.

Caesar had two months with troops aboard and the Senate ten in each sample. An older observer file had eight more Senate transport months at seed 1574821341. Replaying the immediate predecessor ruled out attributing this difference to the current change. Transport time alone cannot measure successful landings.

Two cases still reached zero stability, 1252698794 and 2684354560. Debt in the latter fell from 90 months to 54. Recovery after a lost war still warrants investigation.

## Naval regression positions

Both compressed fixtures are JSON saves generated with 73e7d0fd using a Parthian observer and seed 29. Save Cisalpine after seven ticks. For Iader set t072 loyalty to 58 at the start and save after 24 ticks. These preserve the original order and pickup decisions for replay. The new live start and its funding boundary are covered in test/return-payroll.test.js.
