# Natural naval contact: fifteen ordinary-resource futures

The `tools/natural-naval-contact-cohort.mjs` observer ran fifteen 120-month, seeded futures on the current independent branch. Parthia was the nominal player, so Senate and Caesar both used their normal AI rules. No treasury, ships, fleet orders, intelligence, or war state was injected. Each future performed serialized save upgrades every 24 months. This is an AI-versus-AI observation, not a human Senate campaign.

The observer previously crashed on its first fleet battle: `transportDisruptions` is an object keyed by fleet ID, including when empty, but the script tried to spread it as an array. It now records each keyed disruption with its battle report ID and month. All fifteen futures completed after that correction; `node --test test/naval.test.js` passed 193/193. Existing combat rules were unchanged.

| Seeds | Count | Months with a Caesar war | Caesar combat-fleet active months | Fleet battles |
| --- | ---: | ---: | ---: | ---: |
| 29, 503, 211, 49049, 12345, 7321, 9191, 101, 17, 402, 914, 4109 | 12 | 22 each | 0–8 | 0 |
| 83 | 1 | 47 | 1 | 0 |
| 2027 | 1 | 81 | 10 | 2 |
| 8191 | 1 | 108 | 11 | 0 |

The two seed-2027 battles were in the western zone in months 45 and 46: the Senate Adriatic squadron engaged `market-narbo` and won both. They were **not** encounters with Caesar's Adriatic warships. No transport disruptions were recorded in these fifteen futures. The sample found no month when active Senate and Caesar warship fleets occupied the same sea zone during their war.

The absence of a warship encounter in twelve futures is partly explained by their early peace settlement. In the longer seed-2027 war, Caesar's war fleet spent 71 of 120 sampled months reserved and only ten active, while its treasury reached the −100¤ floor. These observations leave a real question about whether cash-strapped AI courts can maintain useful sea power. They do not justify forcing mobilization or waiving ship upkeep: a squadron at sea still needs crew, stores and a viable land-war budget. The separate human seed-2027 blockade route did trigger three genuine warship battles under normal resources, so fleet combat is reachable through player policy.

Reproduce the observer with `node tools/natural-naval-contact-cohort.mjs --months=120 --count=15`; each output line is a complete JSON future. For one longer war, use `--seed=2027`. Further acceptance requires varied human mixed land/sea commands, comparison of maritime income and land taxation, and historical sea-route review before any production balance change.
