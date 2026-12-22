# Naval discoveries and orders

Shipyards previously listed the unmodified hull duration even after improved shipbuilding or the arrival of a supervisor. The order screen and payment now use shipConstructionPlan. A quote checks technology, the berth, the national three-order limit, workforce, money, manpower and materials without reserving anything. Changing class updates the shortage and duration. An active supervisor and improved shipbuilding can reduce the time to one month. The plan describes work at order time. A later labor shortage can still pause construction.

Four direct material cards compare the current holdings with and without that discovery. The method counts time savings by yard and class, counts yards that could individually start a quadrireme before paying the research fee, tests unpaused inbound cargo capacity under the existing cap, and sums nominal transport capacity. Those transport totals include vessels currently on assignment. The maritime cultural exchange explanation now uses the selected language in both idea panels.

## Passage checks

Cross-checked the cards against Caesar's [Civil War, Book I](https://classics.mit.edu/Caesar/civil.1.1.html) and [Book II](https://classics.mit.edu/Caesar/civil.2.2.html).

| Card | Passage | Scope of evidence |
| --- | --- | --- |
| Improved shipbuilding | I.36 | Caesar reports twelve vessels prepared at Arelate in thirty days. The order discount is a game rule. |
| Heavy naval equipment | I.57 | Brutus's crews prepared grappling gear. A gate for heavier hull classes is a design choice. |
| Repair facilities | II.4 | Massilia refitted older hulls after losses. The passage gives no monthly repair rate. |
| Maritime warehousing | II.22 | Emergency stores at Massilia contained old grain. The cargo cap models a separate gameplay effect. |
| Military transport organization | I.27–29 | Ships returned for another embarkation at Brundisium. The additional carrying capacity is a game value. |

## Reproduction

Run `node --test test/shipyard-quotes.test.mjs` and `node tools/shipyard-quotes-browser.mjs`. The browser uses peace and 500 starting cash for the Senate. At 1440 px in English and 390 px in Chinese it pays 27 for improved shipbuilding, advances four months, reloads, confirms a quinquereme is unavailable, then orders a merchant vessel for 17 cash and 45 manpower. Its two-month queue agrees with the quote. The simulation test separately advances the loaded queue to completion, checks the timber payment and compares all six hulls under an appointed supervisor.
