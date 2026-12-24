# Evacuating a cut-off field army

A small formation isolated in a friendly port can now request extraction to another friendly port in the same sea zone with an open inland exit. The planning range is 1,200 to 3,000 men. Dedicated garrisons and coastal relief forces stay at their posts. The planner checks every land exit, incoming help, both ports, blockade status, stored provisions, crew, hull, capacity and recent reports. It does not inspect hidden enemy strength. It recomputes the plan each month.

A reserve squadron pays six to mobilize and takes two months. The army pays eight when it boards. The planner tests the current projected deficits for refit, collection and crossing separately. It pays no extra income and invents no ships. Subsequent decisions and combat can still change the budget. Failed landings now use the same open-port fallback as disrupted transports.

## Independent evacuation

While one friendly road remains beside hostile territory, the AI can set aside the estimated cost of one passage. A pending probe can trigger the forecast. The actual order still requires isolation and a free army. The August strength mission and September claimant mission yield to this reserve. During mobilization an unsolicited September sale must also leave the buyer enough cash. After a final delivery, an AI convoy facing insolvency next month can enter reserve at its own dock.

Run node tools/ancona-browser.mjs for two campaigns with three bilingual reloads each. The new Parthian observer game starts with seed 12345 and advances six months before import. With no player orders the next nine treasury balances are 25, 48, 46, 44, 26, 11, 2, 1 and 0. XIII embarks at Ancona with 2,986 men and reaches Ravenna in month 13.

Across 42 observer starts of 120 months (muster-budget-cohort.mjs with --long, including --fresh and --extra), only 12345 changed from 6802ec4d. Caesar had two embarked months in one game, seven debt months instead of eight, and no unfunded orders instead of two in that game. Minimum cash fell from -9 to -11 and stability from 45 to 37. The Senate won in month 50 instead of 83. Aggregate wins stayed at 16 Caesar and 26 Senate. One evacuation is limited evidence.

## Historical save checks

Both gzip JSON fixtures were generated from commit 6802ec4d with newGrandGame('parthia'), seed 12345, monthly ticks and JSON upgrade every six months. Ancona uses a copy after eight months with diplomacy to improve relations with Caesar. Narbo uses the unmodified month 48 checkpoint. These old saves preserve the original conditions after the opening strategy changed.

- The Ancona browser replay buys Port Facilities for 42. Caesar receives 29 and starts with 71. Monthly balances are 63, 61, 59, 36, 27 and 18. The two saves in outputs/ancona bracket the purchase.
- Run node tools/fiscal-calendar-browser.mjs --return for the Narbo return and reserve orders.
- Run node --test test/coastal-extraction.test.js test/return-harbor.test.js for route, funding, save and landing checks.
