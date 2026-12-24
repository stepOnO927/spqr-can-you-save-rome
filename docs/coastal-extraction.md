# Evacuating a cut-off field army

A small formation isolated in a friendly port can now request extraction to another friendly port in the same sea zone with an open inland exit. The planning range is 1,200 to 3,000 men. Dedicated garrisons and coastal relief forces stay at their posts. The planner checks every land exit, incoming help, both ports, blockade status, stored provisions, crew, hull, capacity and recent reports. It does not inspect hidden enemy strength. It recomputes the plan each month.

A reserve squadron pays six to mobilize and takes two months. The army pays eight when it boards. The planner tests the current projected deficits for refit, collection and crossing separately. It pays no extra income and invents no ships. Subsequent decisions and combat can still change the budget. Failed landings now use the same open-port fallback as disrupted transports.

## Reproduce

- Run `node --test test/coastal-extraction.test.js test/return-harbor.test.js` for the fallback port after a repulse, the extraction checks and the normal save path.
- Run `node tools/ancona-browser.mjs` to start Parthia with seed 12345, advance eight months, improve relations with Caesar and import the resulting game. The browser buys Port Facilities from Caesar for 42. The sale yields 29 to Caesar, bringing its treasury to 71. Two JSON files in `outputs/ancona` bracket the purchase.
- The Adriatic squadron mobilizes at Ravenna and sails to Ancona. XIII embarks with 2,986 men. Following arrival at Ravenna a land probe costs 14 men. The browser switches languages and reloads three times. The six monthly treasury figures are 63, 61, 59, 36, 27 and 18.
- This is a player-influenced campaign. In the observer run the same army cannot afford the operation at the time the road is cut. Test the 42 observer games separately with `node tools/muster-budget-cohort.mjs 120 --long` plus the `--fresh` and `--extra` groups.

## Comparison with 9aa821eb

With the same Parthian purchase and a reload every six months through month 120, the Senate won in month 71 instead of 58. From month nine onward Caesar spent two months embarked instead of zero, five months in debt instead of zero and reached a minimum stability of 42 instead of 54. This illustrates the cost of the operation in one campaign. All 42 passive observer games matched the prior recorded metrics, including zero Caesarian months embarked.
