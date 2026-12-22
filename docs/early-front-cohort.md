# Early civil war and naval contact

Run `node tools/early-front-cohort.mjs` with the same script on a4f17b86 and this revision. Parthia remains passive. The Roman courts start with ordinary resources. Each simulation stops at civil-war resolution or 24 turns and reloads every six turns. A repeat order means the same army marches back toward a region in the month it reported losing an assault there with at least 20% casualties. This counts orders, including supported ones, regardless of eventual arrival.

| 15 opening seeds | Before | After |
| --- | ---: | ---: |
| Immediate repeat orders | 19 | 10 |
| Land battle records | 193 | 197 |
| Naval battle records | 4 | 4 |
| Senate victories | 7 | 7 |
| Caesar victories | 1 | 1 |
| Still fighting at month 24 | 7 | 7 |

A column with morale at most 55 considers the upper strength estimate in its own fresh battle report after such a loss. If outnumbered at that estimate and lacking synchronized support it seeks a supplied adjacent friendly port or city, or holds. The thresholds are game tuning. A second heavy repulse still triggers the previous fallback. The test changes concealed defenders from 500 to 15,000 without changing the decision, then changes the visible estimate to demonstrate a different decision.

Run `node tools/natural-naval-contact-cohort.mjs --months=120 --count=3` for the longer comparison. The Senate won all three on both builds. Seeds 503 and 2027 ended in March 48 BCE instead of November 49 BCE without a naval battle. Seed 29 ended in November instead of May 44 BCE and produced four naval encounters. The three earlier runs recorded none. In an intermediate build the displaced fleet reached t044 in debt and immediately sailed to intercept a sighting, then reversed course the next month. The final build keeps an outnumbered debtor in reserve at an unblocked harbor when the saving balances its operating budget. The direct blockade test still requires a sortie. Diverging decisions change later random draws, so these samples cannot establish general fleet balance. Seed 8191 also ended four months earlier in the shorter cohort. The Senate advantage still needs investigation.
