# Can a small monthly surplus fund reconstruction?

The grand campaign AI now prioritizes construction of an already researched workshop during peace with at most 120 cash when saving its projected surplus for the three construction months would raise less than the 18 cost. The extra priority needs adequate food (35 and no projected shortfall), timber, an eligible site and no pending workshop. It extends the old emergency rule for net income of 1 or less. Normal research, construction, the 24 cash buffer and market saturation still apply. No income or stability is granted on selection.

## Paired campaigns

Run from the repository root with Node 24 and Git history available. The baseline substitutes the engine and naval rules from 5138a8f2 while retaining this revision's other modules. The player is idle Parthia. Both Roman factions use AI. Every 24 months the state passes through save migration. Each output line contains one campaign's monthly observations. Baseline writes the month 48 saves in outputs. Fork reads those same files. All AI courts use the new rule after the split.

```
node tools/construction-gap.mjs --baseline
node tools/construction-gap.mjs --fork --old-navy
node tools/construction-gap.mjs --old-navy
```

Caesar at month 120. Values are **treasury / projected monthly net / stability / completed workshops**.

| Seed | Old engine | Changed after month 48 | New from start |
| --- | --- | --- | --- |
| 101 | −28 / 2 / 0 / 0 | −28 / 2 / 0 / 0 | 10 / 2 / 91 / 2 |
| 503 | 60 / 6 / 89 / 0 | 29 / 4 / 89 / 4 | 35 / 5 / 88 / 10 |
| 2027 | 44 / 3 / 89 / 1 | 72 / 7 / 89 / 2 | 58 / 9 / 89 / 6 |

All three forks retained the baseline territorial counts (23, 43, 42). The new campaigns held 43, 41 and 51 territories. Changes in wars and other courts' choices limit causal comparisons across fresh starts.

In 503, fleet upkeep rose from 2 to 10 between the baseline and fork, outweighing new workshop income. In 101, the fleet repeatedly lost harbors and had to sail while the army was retreating. At month 84 Caesar had −100 cash and a surplus of 2. A court unable to pay cannot use the new construction priority. Extending this fork with SPQR_SEEDS=101 and SPQR_MONTHS=240 showed cash 10 and stability 4 by month 144, then 32 and 63 at month 240, still with zero workshops.

The Senate still finished the fresh runs with 90–103 buildings against Caesar's 5–13. Future comparisons should separate active fleet costs, relief spending and loss of developed ports. These samples establish that the construction rule can activate in modest economies. They do not establish overall faction parity.

Run `node tools/workshop-browser.mjs` to upload a Senate campaign, observe an AI Parthian workshop in progress, reload it and verify completion in June. The fixture supplies the prerequisite technology. It checks English desktop and Chinese mobile widths.

## Peacetime naval orders

With the same baseline saves, replace `--old-navy` with `--before-watch` to compare the new naval decision against bab37d6d. The same 75 cash and surplus above 3 are required for elective refits. A fleet also needs an actual provisioning destination, a threatened trade route eligible for escort or local piracy above the patrol threshold. The AI budgets 6 for refit, 24 in reserve and a year of projected losses at active upkeep. Only one voluntary refit starts at a time in peace. Wartime and blockade responses use the existing readiness checks. Player orders are unchanged.

Month 120 results, Caesar. Each cell gives **cash / projected net / completed workshops / material discoveries**.

| Seed | Previous navy from month 48 | New navy from month 48 | New navy from start |
| --- | --- | --- | --- |
| 101 | −28 / 2 / 0 / 5 | −28 / 2 / 0 / 5 | 10 / 2 / 2 / 8 |
| 503 | 29 / 4 / 4 / 10 | 44 / 7 / 1 / 15 | 49 / 7 / 7 / 14 |
| 2027 | 72 / 7 / 2 / 10 | 78 / 7 / 2 / 10 | 79 / 10 / 2 / 16 |

In the 503 fork, the Adriatic squadron stayed in reserve at month 120, costing 2 instead of 10. A larger surplus reduced the incentive to prioritize workshops. The 101 wartime retreat and the Senate's advantage in construction remain unresolved. An existing active squadron can still stay on duty after a threat disappears. The rule governs recommissioning only.

The browser check additionally imports quiet and pirate-threatened Adriatic scenarios, saves after one month, reloads and checks the actual April fleet order. The paired scenarios remove Caesar's armies and trade routes to isolate the patrol decision.

## Returning after a sea threat

The AI now recalls idle warships to a reachable friendly harbor when at peace. After three consecutive monthly reviews at the same harbor with no mission, it uses the ordinary reserve action. War or assignment interrupts the sequence. The count uses the campaign calendar, including December 1 BC to January AD 1. Mixed merchant groups and transport-only fleets remain outside this new rule. Emergency economies can still force earlier reserve. A canceled raid can now produce a return order in the same month without a further attack.

The browser scenario starts with pressure 38. Two fleets suppress it in the Adriatic. The Caesarian squadron patrols in April, heads home in June and reaches Cisalpine Gaul in July. A save after the second harbor review is loaded before September layup. Tests also cover renewed piracy, war, missing and repeated reviews.

Use `node tools/construction-gap.mjs --fork --before-watch` for the previous navy (65aedefa) and omit `--before-watch` for the new rule. The baseline snapshots must exist. The following comparisons use the same month 48 saves through month 120.

| Seed | Caesar cash before → after | Senate cash before → after | Senate sum of monthly projected fleet costs before → after |
| --- | --- | --- | --- |
| 101 | −28 → −28 | 405 → 357 | 313 → 313 |
| 503 | 44 → 70 | 1450 → 1997 | 1038 → 484 |
| 2027 | 78 → 67 | 1624 → 2166 | 1038 → 478 |

The wealthier Senate benefits most in the two peaceful forks. Fresh campaigns ended with Caesar on 62, 58 and 62 cash against 1532, 1816 and 2067. Releasing idle ships does not resolve the disparity. The wartime debt in 101 persists.

### Four-year Senate orders

Run `node tools/player-naval-blockade-campaign.mjs` with SPQR_BLOCKADE_POLICY set to blockade and none. The player policy includes returning and laying up depleted vessels. All six campaigns reached month 48.

| Seed | Sorties | Months blockaded | Sea battles | Senate cash with orders / without | Caesar cash with orders / without |
| --- | --- | --- | --- | --- | --- |
| 29 | 3 | 14 | 3 | 1047 / 1150 | 17 / 0 |
| 503 | 3 | 16 | 3 | 1040 / 1058 | 36 / 48 |
| 2027 | 2 | 11 | 2 | 937 / 1073 | 41 / 18 |

No-order runs had zero blockaded months and zero observed sea battles. The active policy costs money across all seeds and only reduces Caesar's final treasury in one. The other courts and combat rolls can change as play diverges.

## Investment after recovery

At a net of six, three months cover the nominal workshop price. The AI previously stopped prioritizing workshops there, even though general construction requires more than 120 cash. In seed 101 Caesar ended 52 of the first 120 months with at least six projected net and 42 cash. End-of-month balances alone cannot establish affordability at order time.

The new peacetime policy applies to all grand campaign AI courts. From six net onwards, the workshop order must leave 24 plus the 18 nominal price of a replacement project. Only one priority workshop can be in progress. The old low-income reserve, hunger checks, market cap, site and material costs still apply. The policy changes no player prices, revenues or opening resources.

Set SPQR_MONTHS=240 and run `node tools/construction-gap.mjs --before-investment` and `node tools/construction-gap.mjs`. The control loads the engine and naval rules at abb04ced. The same idle Parthian player, seeds and 24-month save upgrades apply to both runs. Each pair shows control → revised at month 240.

| Seed | Caesar cash | Caesar projected net | Caesar workshops | Senate cash | Senate projected net |
| --- | --- | --- | --- | --- | --- |
| 101 | 53 → 265 | 6 → 25 | 8 → 30 | 3850 → 3691 | 26 → 25 |
| 503 | 69 → 155 | 6 → 25 | 12 → 30 | 4317 → 4383 | 29 → 29 |
| 2027 | 88 → 126 | 6 → 25 | 3 → 30 | 5022 → 4877 | 30 → 30 |

Caesar held 43, 41 and 42 sites respectively under both policies. Each observed 22 months at war. Seed 503 had less cash at month 120 (45 versus 58) and fewer material discoveries at month 180 (25 versus 30). All six ended with 34. Monthly operating budgets converged but accumulated cash did not. All three revised courts reached the full-return limit. Check whether they overinvest under renewed military pressure.

With SPQR_RECOVERED=1, `node tools/workshop-browser.mjs` gives Parthia the prerequisite, an increased local tax base and 60 cash. It checks workshop construction, load and completion in June on English desktop and Chinese mobile, followed by the quiet and threatened harbor scenarios.

With --fork and SPQR_SEEDS=101, the month 48 save starts at 5 cash while still at war. At month 120 both versions held −28 and at month 240 both held 32 with 23 territories and no workshops. The treasury never exceeded 50 from month 144 onward and the missing craft technology prevented construction.

## Rebuilding without craft knowledge

The preceding investment results describe a87b8c7e. A second rule now allows a peaceful court with no buildings or active sites to pay for craft research in a regular four-month research window even at 55 cash or less. It must have a positive surplus below six, stability of at least 45, no food pressure, a suitable site and timber, and retain 24 after the quoted research cost. The standard research and construction orders still charge separately.

Replaying the same seed 101 month 48 fork, the court learned the technology at month 214. Construction began at 219 and finished at 222. Month 240 ended at 43 cash, six projected net, four workshops and stability 63. The new policy did not prevent the earlier debt or recover the lost territories.

Repeated fresh 240-month campaigns under both rules (same seed order as above) ended at Caesar cash 155, 139, 110 and net 24, 25, 25. Senate cash was 4385, 4344, 5092 and net 28, 30, 30. Caesar still had 30 workshops and 34 material discoveries in each. Other courts can also use the new research rule, so the fresh campaigns are not isolated changes to one faction. The Senate cash advantage remains substantial.

The browser test also imports a March campaign with a 42 cash Parthian treasury and no workshop knowledge. The April balance of 26 includes two income and 18 spent on research. Both languages load the April save and complete research in July.
