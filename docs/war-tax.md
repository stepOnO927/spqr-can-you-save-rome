# Wartime payroll and municipal taxation

An AI government can now use the existing high tax rate after exhausting its treasury in a non-rebel war. This is a gameplay rule. The amount, thresholds and duration do not claim to reconstruct Roman tax rates.

The court must already have called for municipal contributions within the previous twelve months. Its normal monthly budget must be negative and the higher rate must improve the forecast. It requires 45 stability, 12 grain, at least 30 loyalty and satisfaction everywhere, and 55 loyalty plus 50 satisfaction in at least three quarters of its territories. The extra tax lasts at most three monthly settlements, with twelve months between starts. Peace, a balanced normal budget, recovery to 24 treasury or loss of civic support ends it on review. Explicit orders clear automatic control. A temporary rate uses ordinary settlement, including the loss of loyalty and satisfaction.

## Matched trials

Run `node tools/muster-budget-cohort.mjs 24` on 271ba210 and this revision. The inactive player is Parthia. Each of 15 campaigns stops after 24 months or at a Roman outcome. Saves are reloaded every six months. Counts below sum end-of-month observations for Caesar. The original and final trials each covered 312 months. Low cash means less than the 24 needed for one levy. Debt means a negative treasury.

| Trial | Low cash | Debt | Months with multiple reinforcement requests |
| --- | ---: | ---: | ---: |
| Previous | 140 | 7 | 5 |
| Count pending reinforcements toward force targets | 144 | 11 | 0 |
| Also reserve pay before August intelligence missions | 141 | 27 | 0 |
| Tax with less than 24 cash and a negative budget | 143 | 4 | 5 |
| Tax within three months of projected debt | 138 | 4 | 5 |
| Tax at zero cash or below | 136 | 3 | 5 |

Only the last policy shipped. Simultaneous requests can protect different fronts. Removing them did not improve solvency. Projected debt alone also proved a poor trigger. In a 120-month run of seed 29 it took the minimum treasury from 2 to −26 and stability reached zero. The final rule preserved a minimum of 2 in that run. Seeds 503 and 2027 retained their previous minimum of 3. Run `node tools/natural-naval-contact-cohort.mjs --months=120 --count=3` for those trials. No Roman embarkation was observed in any of those three runs.

In a separate 120-month trial of seed 49049, the previous engine spent 44 months in debt with a minimum treasury of −51. The new engine spent 21 months in debt with a minimum of −35 and three months of emergency taxation. Stability still reached zero in both versions and the Senate won both wars. Run `node tools/muster-budget-cohort.mjs 120 49049 --long` with the respective engine versions. This mode continues observing after the Roman result.

The original and final 24-month cohorts both ended with seven Senate wins, one Caesarian win and seven unresolved wars. These are small deterministic comparisons. They do not establish that the factions are balanced.

Run `node --test test/war-tax.test.js` to check automatic expiry, local costs, save recovery and explicit tax orders. Run `node tools/war-tax-browser.mjs` for five browser turns in seed 49049 with two reloads and a language switch.
