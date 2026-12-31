# Governing after the Roman settlement

Run `$env:SPQR_MONTHS='144'; node tools/caesar-opening-balance.mjs` in PowerShell. Default duration stays 120 months. The [two recorded runs](postwar-replay.jsonl) repeat the Standard commands from [the opening trial](ten-year-balance.md). The same spending rules decide whether to restore normal taxation. Both gained a settlement after 14 turns with four paid reinforcements and 14 marches. Both previously lost the campaign in month 53. The replay advances through 130 further months and reloads a JSON save each year.

At the first settlement, seed 101 had 27 cash and a food deficit of 60. The old monthly forecast was −3 cash and zero grain. High taxes continued because the order policy waited for a four-unit cash margin. Food arrears kept reducing stability and loyalty. Losing the reserve harbor then raised naval upkeep from 2 to 10. At the old endpoint both commands had −100 cash.

## Accounting change

For up to 48 months measured from a Roman civil victory, the victor pays 35% of campaign payroll and half rations on the first 12,000 troops. The regional food charge falls from two to one per theater. Troops beyond that cap and all fleets still cost full price. A foreign war restores full rates, and the clock continues. Rebellions alone do not remobilize the entire state. Both Roman commands and both types of civil victory use the same rule on the grand map.

Below 60, local satisfaction can recover two points and loyalty one per turn during this period with nonnegative treasury and ordinary or low tax. Stability below 60 can recover one point with food and funds. Other penalties still apply. No standing debt or food deficit is forgiven. A high-tax player can still lose popular support. The dates come from the existing outcome, so reloading cannot restart the interval. An already finalized defeat stays final.

## Observed checkpoints in both runs

| Month | Treasury | Food | Stability | Monthly cash | Monthly grain |
| --- | ---: | ---: | ---: | ---: | ---: |
| 21 | 17 | 12 | 24 | 0 | 9 |
| 53 | 87 | 225 | 56 | +4 | +8 |
| 64 | 132 | 225 | 60 | +2 | +1 |
| 120 | 244 | 225 | 60 | +2 | +1 |
| 144 | 292 | 225 | 60 | +2 | +1 |

Both switched to normal taxes at the settlement, held Rome at every recorded checkpoint, had no months in negative cash and finished unfinalized. Grain net is before the storage ceiling. The order script did not move troops after victory. An isolated western force continued suffering attrition. These two runs establish sustained government for this specific strategy, not safety in every campaign.
