# Scouting a second road

A supplied army of at least 5,000 with morale of 65 or more can scout a second road while consolidating a captured port. Its faction must hold Rome. The port must lie outside the Rome, northern Italian and Cisalpine theaters, with at least three hostile land exits including an inland option. Current ownership, roads, terrain, port supply and legal march times are public. No actual defender count is used to rank the routes.

The commander compares direct roads of up to three turns. For a second coastal option with supply of at least five, the court needs 20 grain plus projected food losses through the march and three more months. An equal-time alternative can also lead around a frontier position to a further enemy road. The ordinary scouts order costs 4 treasury and 2 food. The usual recon reserves still apply, with at least 28 treasury and 14 food plus four months of net food losses required here.

Only a report at most one month old, undisputed and with an upper estimate no greater than half the column, moves the alternative to the front of the target list. The existing risk and movement checks still run. After a bypass, the army can deal with a surrounded inland road junction before marching deeper. This requires a recent scout report by the same column at its present location, a one-turn march and at least three land exits all under friendly control.

## Verification

- `node --test test/frontier-roads.test.js` covers a saved pending observation and march, a stale report, conflicting sources, unknown strength, strong opposition and a concealed army changed to 42,000. A controlled copy with 50 grain tests the direct three-month coastal road to Saguntum. A copy with 15 grain skips the order.
- `node tools/relay-browser.mjs --roads` follows the ordinary seed 503 observer game through month 16. It exercises the English and Chinese atlas, the defense of Rome, an actual scout order at Tarraco, the delayed 0–500 estimate, the march to Osca and the subsequent capture of Ilerda. Reloads occur in months 6, 12, 13 and 15.
- `node tools/settlement-route-trace.mjs` compares the same thirteen starts that previously yielded Caesarian wins. Eight still take Ilerda then Osca on the formerly dominant schedule, four reverse the order, and one enters the next theater on a different schedule. These are fixed opening cases, not the new winner list.

## Comparison against 8e0c6924

Standard with idle Parthia, reloading every sixth month. Run `node tools/muster-budget-cohort.mjs 120 --long` for the ten-year sample and `node tools/muster-budget-cohort.mjs 120 --fresh` for the separate sample through settlement.

| Metric | Ten years before | Ten years after | Through settlement before | Through settlement after |
| --- | ---: | ---: | ---: | ---: |
| Caesar wins | 6 | 6 | 7 | 8 |
| Caesar debt months | 87 | 78 | 80 | 72 |
| Caesar food shortages | 25 | 25 | 18 | 18 |
| Caesar stability collapses | 2 | 2 | 2 | 2 |
| Senate embarked army months | 10 | 2 | 4 | 4 |
| Caesar embarked army months | 0 | 0 | 0 | 0 |

An abandoned trial that bypassed Ilerda without securing the rear and allowed the new scouting rule in the Italian core had 130 shortage months and 211 debt months in the ten-year sample. In the final comparison seed 17 changed from a Caesarian victory to a Senate victory and accounted for the eight fewer Senate embarked months. Seed 4109 went the other way. All fourteen Caesarian wins occurred at month 22. Operations vary at the road junction but the settlement timing remains concentrated. The coastal march is verified in a controlled scenario only. A longer road by land does not count as sea transport.
