# Estate policy and migration

The bilingual Restrictive Estate Labor card promised half the normal distressed outflow. The old calculation halved the maximum alone. A paid Egyptian adoption followed by JSON save and reload reproduced 40 emigrants instead of 20 from a productive rural district of 20,000. The old test used 100,000 residents, where both calculations give 75.

The policy now halves the ordinary departure group, rounding down to whole people. The minimum resident population and space at the destination can still prevent a move. This applies only to productive plains and hills under the equipped policy. Knowledge alone leaves the ordinary rule in force. No stored field changes.

| Residents | Ordinary departures | Restricted departures |
| ---: | ---: | ---: |
| 20,000 | 40 | 20 |
| 20,500 | 41 | 20 |
| 50,000 | 100 | 50 |
| 74,999 | 149 | 74 |
| 75,000 | 150 | 75 |
| 100,000 | 150 | 75 |

The regression in test/development.test.js covers all six sizes, a forest control and conservation of population across the two provinces. It isolates one migration step with food available and room in the destination.

## What the texts support

- [Cato, On Agriculture 5](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cato/De_Agricultura/A%2A.html) addresses the overseer and explicitly refers to enslaved workers. His instructions on discipline and provisioning give context for the policy. The numbers above are simulation choices.
- [Cato, On Agriculture 136](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cato/De_Agricultura/I%2A.html) gives grain shares around Casinum and Venafrum. Land quality and threshing matter. The game's share tenancy policy extrapolates from such local arrangements.
- [Varro, On Agriculture 1.17](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Varro/de_Re_Rustica/1%2A.html) distinguishes hired hands for seasonal work from other forms of agricultural labor. The game gives seasonal hiring its own migration rule.

These passages were checked through indexed excerpts. Direct requests from this environment failed, so live access for players remains unverified. None of these passages supplies an empire-wide migration rate or a 49 BCE law binding tenants to the soil.

## Ten-year comparison

Run tools/phase-xiv-opposed-policy-campaigns.mjs with SPQR_POLICY_GROUP=estates and SPQR_POLICY_MONTHS=120. Three Standard Senate openings (101, 503, 2027) each fund Public Works and Estate Organization. The control stops there. Each alternative pays for one additional research project and adoption. The simulation checks snapshot equivalence after a JSON save upgrade every 24 months. The player gives no military orders and declines settlement offers. This tests sustained economic choices under AI activity, leaving player-directed warfare for separate review.

Month 120 results across the three openings follow. Satisfaction is a rounded average across all held territories. The distressed count is restricted to productive rural territories below 35 civic satisfaction.

| Policy | Monthly food net | Rural districts distressed out of 9 | Mean satisfaction | Treasury relative to matched control |
| --- | ---: | ---: | ---: | ---: |
| Control | 25–27 | 0 | 69 | 0 |
| Restrictive labor | 29–31 | 9 | 60–63 | −374 to −368 |
| Share tenancy | 22–24 | 0 | 74–77 | +118 to +131 |
| Seasonal contracts | 28–30 | 0 | 69 | −367 |

Each policy ended with 300 stored food on seed 101 and 325 on the others. Positive food flow did not increase final stocks in these openings. The cards now show how many territories qualify, how many fall below the migration threshold, and current stores and capacity. An extra warning appears for food bonuses at full capacity. No policy has been priced on the assumption that all campaigns run a surplus.

### Mobilization stress test

Repeat with SPQR_ESTATE_MOBILIZE=1 to attempt one legal levy each month from months 12 through 26 in the most loyal held district. All twelve campaigns ended at the treasury floor of −100. The control raised 12 levies, restrictive labor and share tenancy 11 each, and seasonal contracts 10. For seeds 101, 503 and 2027 respectively, control stocks ended at 283, 98 and 111. Share tenancy ended at 283, 91 and 93. Restrictive and seasonal policies both filled stores at 300, 325 and 325. Both funded fewer soldiers than the control, so the food difference cannot be attributed solely to production. The two 11-levy alternatives had matching end troop counts within each seed. Neither reached famine in the six-month samples. Deficit spending and the treasury floor warrant separate review.

The full Phase XIV browser run covered 45 navigations. A focused browser rerun verified the added agricultural context and policy replacement in both languages. The combined development and grand campaign suite passed 196 checks, and all 50 paid ideas survived their save round trips.
