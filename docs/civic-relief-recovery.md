# Civic relief and emergency discharge

## Player decisions

In either campaign interface, open the treasury budget. Below 45 stability, funding civic relief spends 10 from the treasury for 3 stability immediately. The decision and paid receipt use the same calendar month, including across a JSON save. The AI keeps its existing preference for a cash reserve above 25 before using this action. The player can spend the last 10, with a warning when the projected next settlement would leave the treasury negative.

Normal demobilization still requires peace. During war on the grand map, a player in debt with stability below 45 may instead discharge soldiers from one idle army each month. Movement, siege, training, reconnaissance, foreign territory and local hostile contact disqualify units. The decision releases at most 3,000, leaves at least 1,500, and returns 75% to manpower rounded down. There is no cash refund. The budget panel recalculates monthly income with the proposed force level and asks for confirmation. This exception is a balance choice. AI courts have no new automatic wartime discharge order.

## Paired Standard Senate runs

Run tools/phase-xiv-opposed-policy-campaigns.mjs with SPQR_POLICY_GROUP=estates, SPQR_POLICY_MONTHS=120, SPQR_ESTATE_MOBILIZE=1 and SPQR_ESTATE_RECOVERY=1. Set SPQR_ESTATE_DISCHARGE=0 for the first group, then 1 for the second. Both groups use seeds 101, 503 and 2027 crossed with the four agricultural plans. All 12 pairs had identical month 48 snapshots. The player attempts 15 levies in months 12–26, lays up eligible fleets and raises taxes in month 49, then restores normal taxation in month 53. Both strategies consider relief if affordable without an immediate projected deficit. The second also considers emergency discharge from month 53 when in debt with projected net below 5, selecting the highest saving. No additional field orders were issued.

| Month 120 measurement | Fleet and tax response | Also allowing emergency discharge |
| --- | ---: | ---: |
| Runs funding relief | 0/12 | 12/12 |
| Stability above zero | 0/12 | 7/12 |
| Positive treasury | 0/12 | 6/12 |
| Both positive | 0/12 | 4/12 |
| Soldiers voluntarily released per run | 0 | 7,051–17,788 |

These tests measure one demanding recovery strategy. Even after spending, renewed arrears can erase the benefit. Recovery in war is costly, and these trials do not establish a human win rate or an ideal balance.

## Checks

949 Node tests passed. The browser checks in tools/idle-fleet-budget-browser-smoke.mjs cover both interfaces in English desktop and Chinese mobile. The relief route tests renewed debt warnings, spending and a disabled repeat order. With SPQR_TEST_DISCHARGE=1, cancellation preserves the choice, then a confirmed 3,000-person discharge returns 2,250 to manpower. The displayed monthly balance moves from −13 to −11, then −3 after laying up the Adriatic fleet.
