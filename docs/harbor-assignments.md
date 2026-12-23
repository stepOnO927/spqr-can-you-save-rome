# Harbor assignments and Roman naval mobility

## What changed

A standing garrison, a unit in training or a command already gathering intelligence no longer reserves transport capacity at a harbor. Two field commands can still use separate convoys. The risk check and actual AI embarkation use the same selection rule. A dated threat can make a screened squadron preferable to an unescorted one. If the reported strength exceeds both screens, the command can still refuse. No enemy manifests are read. The player's existing convoy selection rule is unchanged.

- `node --test test/harbor-lift.test.js` covers patrol release, one and two armies, reload, no report, an escortable threat and an overwhelming threat.
- `node tools/relay-browser.mjs --harbor` starts a controlled eastern war with two squadrons in Brundisium. The unescorted squadron appears first. A dated report estimates one to two hostile vessels. The army boards the screened fleet, passes through t082 and reaches t087 in eight months with three reloads and a language change.

## Ordinary starts

Run `node tools/natural-naval-contact-cohort.mjs --months=120 --count=15`. Parthia is the inactive player. Both Roman commands run autonomously. Every 24 months the observer upgrades a cloned save. The runs use the same opening map and different random seeds.

| Seed | Roman result | Fleet battles, all powers | Senate open landing months | Caesar open landing months |
| ---: | --- | ---: | ---: | ---: |
| 29 | senate military | 3 | 0 | 0 |
| 503 | senate settlement | 1 | 0 | 0 |
| 2027 | senate settlement | 1 | 0 | 0 |
| 211 | senate settlement | 1 | 0 | 0 |
| 49049 | senate military | 2 | 1 | 0 |
| 8191 | senate military | 0 | 0 | 0 |
| 12345 | senate military | 1 | 0 | 0 |
| 83 | senate settlement | 1 | 0 | 0 |
| 7321 | senate settlement | 2 | 0 | 0 |
| 9191 | senate military | 1 | 0 | 0 |
| 101 | senate settlement | 0 | 0 | 0 |
| 17 | senate military | 0 | 0 | 0 |
| 402 | senate settlement | 0 | 0 | 0 |
| 914 | caesar settlement | 1 | 0 | 0 |
| 4109 | senate military | 1 | 0 | 0 |

The Senate won seven military victories and seven settlements. Caesar won one settlement. Neither Roman command recorded an embarked army month. These runs establish a persistent imbalance in this opening. They cannot establish the odds for a human campaign.

| End-of-month field army observations | Senate | Caesar |
| --- | ---: | ---: |
| Direct hostile coast | 78 | 131 |
| Fare unaffordable | 0 | 28 |
| No single squadron large enough | 1 | 23 |
| Sufficient capacity only in reserve or mobilization | 0 | 72 |
| Suitable active capacity elsewhere | 74 | 8 |
| Fleet returning to port | 2 | 0 |
| Embarkation available without a reported naval overmatch | 1 | 0 |

Among observations lacking lift, a land route of at most five edges existed in 71 Senate and 50 Caesarian cases. That measure allows hostile territory. It does not measure safe passage or marching time.

In seed 49049, month 15, Pompey had 5,075 men at Ancona. A legal march preview to Ravenna quoted two months and eight treasury. The only local Ravenna estimate was twelve months old. The Senate's broader estimate of Caesarian strength was 10,000. The defensive port rule checked the adjacent land front first. Pompey held, sent scouts to t012 in month 16 and marched there in month 17. Counting the fleet in port as a missed guaranteed invasion would overstate what the commander knew. Further balance work should examine the cost of mobilizing under a deficit and how commanders compare adjacent land threats with distant landings.
