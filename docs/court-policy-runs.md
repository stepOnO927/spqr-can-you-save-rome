# Paid policy choices across all nine playable courts

The [ledger](court-policy-runs.csv) includes defeats. Each row is one Standard grand campaign. The observer stops at finalization, checks payments against quotes and reloads JSON every twelve actual months. The reload check compares faction finances, grain, troops, morale-related civic indicators, territories, battles, active slots and the count of known ideas. Debt counts negative treasury months. Hunger counts months ending with zero or less national food. Neither measures local shortages or arrears directly.

Every court attempts the same ten studies in the same order of preference. A purchase must leave at least 35 in cash. The control pays for knowledge alone. The other two groups attempt five institutions each, including legion training or frontier defense. The strict queue waits on a learned but ineligible choice. The flexible queue tries other categories and records skip reasons. Neither bypasses eligibility. A different treasury can change which study is affordable next. The ledger lists actual institutions at the last turn.

The player issues no troop orders, declines pending settlements and leaves all opponents under normal AI control. These runs measure exposure to the cost of institutions. They do not measure faction win rates. See [manual orders](atlas-difficulty-play.md) and [defensive responses](land-retreat-replay.md) for active play.

## Observations

Across 135 attempts the calendar advanced 12,306 months and 1,008 annual reload checks passed. No national food stock ended a month empty.

| Series | Runs | Reached horizon | Months in debt by plan (coercive / civic / control) | Active policies at last turn summed across courts (same order) |
| --- | ---: | ---: | --- | --- |
| Strict, ten years before the AI fix | 54 | 45 | 558 / 0 / 0 | 31 / 22 / 0 |
| Flexible, ten years before the AI fix | 54 | 45 | 558 / 26 / 0 | 31 / 28 / 0 |
| Flexible, three years after the fix | 27 | 24 | 0 / 0 / 0 | 13 / 7 / 0 |

Both ten-year series lost Caesar in month 10 on both seeds and Parthia in month 82 on seed 503, across all three plans. The shorter series lost Caesar on seed 101. Repeated openings are paired comparisons. The shorter series cannot establish ten-year solvency after the AI change.

On seed 503, Numidia and Mauretania each ended with projected net +1 in the control and −1 with legion training. The two-point monthly upkeep buys stronger attacks and recruit morale. Both spent 72 months in debt under that plan. The flexible civic route activated six additional institutions overall but Egypt on seed 101 spent 26 months in debt. Checking projected income before adoption matters even when the immediate bill leaves a cash reserve. Senate control on seed 101 ended with 2,359 cash. Large peacetime surpluses and small-state debt remain possible.

An Egyptian court without Roman communities could study senatorial consultation but could not implement it. In the strict queue that stopped later civic adoptions. Separately, AI scoring treated unusable knowledge as a reason to deprioritize the entire category. Under controlled conditions a court with stability 50 chose cultural accommodation instead of public legal reference. At stability 80 a missing building diverted research from rhetorical education to central administration. The [regression](../test/development.test.js) compares the same choices with and without that knowledge. Both now match and the learned idea remains available for future use.

## Reproduction

Use the observer at c86fbb5c for the first two series and the corrected game at 6b918540 for the third. Use separate output files in the same location. Run the ledger command from the corrected checkout.

```powershell
$env:SPQR_POLICY_MONTHS='120'
$env:SPQR_POLICY_SEEDS='101,503'
node tools/phase-xiv-opposed-policy-campaigns.mjs --all-courts > strict.log
node tools/phase-xiv-opposed-policy-campaigns.mjs --all-courts --skip-blocked > flexible.log

$env:SPQR_POLICY_MONTHS='36'
$env:SPQR_POLICY_SEEDS='101'
node tools/phase-xiv-opposed-policy-campaigns.mjs --all-courts --skip-blocked > replay.log
node tools/court-policy-ledger.mjs strict.log flexible.log replay.log > ledger.csv
```
