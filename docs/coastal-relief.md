# Coastal relief and postwar payroll

> The results below describe the builds before the Italian campaign update. The current [Italian bridgehead comparison](italian-bridgehead.md) explains why the old seed 4109 voyage now uses a controlled month-3 manpower restriction in the browser check.

## Orders

A Roman AI can now raise a levy across the water when a friendly frontier port has loyalty below 40 and a defender strong enough to hold while it waits. The recruiting harbor must have at least 60 loyalty, a direct sea connection and no hostile land front. A land neighbor is excluded. The court needs positive cash and food margins, funds for recruitment and passage, and another levy in reserve.

The squadron needs room for real troops. The planner considers ship condition, blockade and reported danger. It can recall a distant merchant escort only when it cannot reach any remaining leg in time and the other safety checks pass. The fleet returns under an ordinary order. On the following turn the army checks ownership, war, fleet and risk again. The regular movement system charges 8 and resolves the voyage, including interception. A changed destination cannot silently turn relief into an invasion. The arriving levy holds while the front remains active.

A recently attacked port with a laid-up fleet can keep its last defender from taking a friendly road detour if two months of forced sailing would exhaust the treasury.

## Recovery

During the first twelve months after the Roman settlement, either signatory in debt at peace can sell grain with at least 90 in stock and a nonnegative food balance. The same annual receipt, reserve and price apply. A defeated AI at peace can release idle field levies when a quarter of deficit spending would exhaust the treasury or a balanced budget leaves outstanding debt. Existing demobilization retains at least 1,500 soldiers and returns 75% of released men to manpower. No arrears are forgiven.

## Checks

- Run `node --test test/coastal-relief.test.js test/grain-sale.test.js test/relay-staging.test.js`.
- Run `node tools/relay-browser.mjs --coastal` for the unmodified Standard Parthian observer opening with seed 29. The Senate recruits at Iader in month 7, sails in month 8 and reaches Ariminum in month 10. Check both languages and reload in months 6 through 9.
- Run `node tools/relay-browser.mjs --pickup` for a separate controlled pickup. Iader starts at loyalty 58 in that fixture to leave the ship available for its previous assignment. The ordinary campaign data is unchanged.

## Ten-year comparison

Fifteen matched Standard starts, inactive Parthia, 120 months each, JSON reload every six months. The baseline precedes coastal relief. Counts are cumulative end-of-month observations.

| Metric | Before | After |
| --- | ---: | ---: |
| Senate campaigns with embarked troops | 0 | 4 |
| Senate embarked army months | 0 | 8 |
| Caesar embarked army months | 0 | 0 |
| Senate victories | 14 | 14 |
| Senate debt and shortage months | 0 | 0 |
| Caesar debt months | 100 | 134 |
| Caesar shortage months | 25 | 25 |
| Caesar campaigns reaching zero stability | 2 | 3 |

Seeds 29, 9191, 17 and 4109 each recorded two months aboard. These were friendly crossings. The sample provides no evidence of an unassisted hostile landing or Caesarian embarkation.

Seed 4109 accounts for 24 of the 34 additional debt months. In the replay the Caesarian fleet was active in months 40, 56 and 66. Treasury reached −27 in month 68. By month 70 the budget was balanced with 4,254 soldiers but still owed 21. After demobilization, month 72 had 1,500 soldiers and a surplus of 2. Stability had already hit zero. Month 84 had positive cash and month 120 ended at stability 31. Recovery does not prevent the collapse. Earlier naval evacuation and wartime payroll decisions need further testing, as does the imbalance in victories.

## Choosing a reserve berth

The naval phase issues return orders before land movement resolves. A port with a quiet land border this month can face an enemy next month if an adjacent friendly province falls. In the grand campaign, when the nearest harbor lacks a stationary friendly defender of at least 1,200 men, the AI checks both the harbor and the next friendly land province for a hostile border. It prefers a friendly, unblocked harbor in the same destination sea zone with neither exposure. If every harbor is near the front, it still prefers one without a direct hostile border over one on the border. Sea links do not count as a land frontier.

A damaged squadron or a treasury already in debt can choose an alternative with the same route. A longer escape still requires the existing hull, cash and supply checks. The decision uses territorial ownership and friendly garrisons. It never queries hidden enemy formations or their march orders. The player retains direct control of fleet orders.

- `node --test test/reserve-berth.test.js` covers an insolvent damaged fleet, an alternative behind a friendly buffer, a defended harbor, a fallback and reload during the voyage.
- `node tools/relay-browser.mjs --berth` advances an unmodified Standard Parthian observer game with seed 4109 to month 48 using six-month save cycles. The browser imports it and advances months 49–60 in both languages. It saves every turn and reloads at months 54, 56 and 57. The Caesarian squadron leaves Narbo for t055 in month 56 and is in reserve from month 57 through 60.
- `node tools/muster-budget-cohort.mjs 120 --long` repeats the fifteen starts above with the same six-month save cycle.

Compared with f37eece5, Caesarian debt months fell from 134 to 117. Seed 12345 improved from 53 to 35 months. In 4109 the minimum balance improved from −27 to −11 but debt lasted 28 months, one longer, with three grain sales instead of four. The other thirteen starts had identical summary metrics. Three campaigns still reached zero stability, there were 25 shortage months, and the Senate still won fourteen times. The new total remains above the 100 debt months measured before coastal relief.
