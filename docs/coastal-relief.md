# Coastal relief and postwar payroll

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
