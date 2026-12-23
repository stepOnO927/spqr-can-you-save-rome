# Last payroll before docking

A fleet on a return order in the destination sea zone still pays active upkeep before it docks. The post-siege decision used to ignore that final bill. The AI now prices a follow-up urban levy against the months until the first paid squadron docks, including reinforcements already on the way. This is a forecast. No resources are given to the AI. Front-line alerts retain their previous rules.

## Replay

- Run `node --test test/conquest-budget.test.js`. With one payment left, an urban relief order costs 24 and needs 15 more in the treasury. With another reinforcement pending, that becomes 18. A save round trip must preserve the boundary. A fleet without a return order does not trigger this restriction.
- Run `node tools/fiscal-calendar-browser.mjs --docking`. Import Parthia seed 3865470566 after 20 months, advance five months and reload and change language after the first. XIII should hold Rome with 3,810 men. Check 27, 18, 51, 42 and 41 treasury as the Adriatic squadron returns to t003 and enters reserve.
- Run `node tools/muster-budget-cohort.mjs 120 --long` and repeat with `--fresh`. Each run reloads every six months. These are AI observer games, with no human orders.

## Results and limits

Against the prior policy cohorts, 29 of 30 runs had identical recorded metrics. In seed 3865470566 the Senate won in month 77 instead of month 70. Caesarian shortage months fell from 18 to zero, and indebted months from 85 to 55. Across the additional fifteen seeds the total fell from 179 to 149 indebted months. The original fifteen stayed at 27. Both 3865470566 and 2433814801 still reached zero stability.

A broader six-month check on field victories and siege captures overturned 13 of the 14 Caesarian wins and broke existing garrison behavior. That experiment was discarded. The open-field reinforcement at month 22 in seed 2433814801 has a distinct context. A fleet is already laid up when the order is given. It loses its second harbor later and incurs six more active payrolls en route to Narbo.
