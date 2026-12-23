# AI embarkation and onward fares

A convoy available at the first harbor can dock and carry the same unit onward. The army planner checked the same eight treasury twice. In the controlled eastern relay, a treasury of 8 or 15 therefore sent the army to the first island without the second fare. The route search now carries cumulative transport cost and revisits a junction when a cheaper approach leaves more money for crossings. It still charges only the leg ordered. Future spending, enemy action and loss of access can still interrupt the journey.

- Run `node --test test/relay-staging.test.js`. The test imports the starting state again at 8, 15 and 16 treasury. At 16 the army sails and retains 8.
- The Caesarian scenario places VIII and its own Adriatic squadron at Massilia. At seed 402 the army lands at Emporiae after two reloads. A report of superior enemy strength in the western zone redirects the expedition to Pisae. The same warning at departure leads to a land move.
- Run `node tools/relay-browser.mjs` for 36 months with four reloads and language changes. The Senate crosses both legs and completes its evacuation.
- Run `node tools/muster-budget-cohort.mjs 120 --long`. All 15 records matched the saved sailing cohort by seed. Monthly snapshots still give two Senate months at sea and none for Caesar. There were six Caesarian and nine Senate victories. This controlled embarkation does not resolve naturally occurring AI inactivity.

The fiscal investigation remains open. In the ordinary seed 402 run a fleet leaving the Adriatic has four sailing steps and one docking turn at month 20. The treasury is 34 and the monthly balance is −9. Debt begins in month 24. An experimental earlier surcharge with a two-thirds support threshold increased debt months from 28 to 30 and failed to prevent zero stability. That experiment was discarded.
