# Prolonged army arrears

The monthly debt check follows naval settlement. A faction at the −100 treasury floor with a negative recurring budget accrues one month of severe arrears. A positive cash movement above that floor or a nonnegative monthly budget resets the count. Ordinary debt still reduces stability and morale. Earlier saves without the counter start at zero.

After two full warning months each army loses 2% of its current soldiers, rounded down, at every qualifying settlement. These are tuning choices. A unit below 50 men loses nobody to this rule. Desertions lower future pay and food demand. Unlike voluntary peacetime demobilization, they return no manpower. There is no separate fleet desertion roll. The simulation applies the rule to AI factions without showing their private losses.

The player gets a warning and a first-loss notification. Later losses appear in the economy section of the monthly briefing and the chronicle. Budget and pre-battle text show the count and exit conditions. Crisis records and actual departures survive JSON save upgrades.

## Matched ten-year runs

Use tools/phase-xiv-opposed-policy-campaigns.mjs with SPQR_POLICY_GROUP=estates, SPQR_POLICY_MONTHS=120 and SPQR_ESTATE_MOBILIZE=1. Repeat with mobilization set to 0. The Standard Senate openings use seeds 101, 503 and 2027 with four policy choices each. These are scripted stress tests. The player does not issue field orders. The comparison baseline is commit 2a21744a.

| Month 120 | Earlier 12 mobilizations | Updated 12 mobilizations | Updated 12 without repeated recruitment |
| --- | ---: | ---: | ---: |
| Average soldiers | 35,859 | 23,529 | 3,859 |
| Monthly budget range | −17 to −5 | −3 to +1 | +14 to +22 |
| Nonnegative monthly budget | 0 | 9 | 12 |
| Treasury above −100 | 0 | 4 | 12 |
| Stability | 0 | 0 | 56 |
| Recorded desertions per campaign | n/a | 7,097 to 17,434 | 0 |

All mobilized runs remained in debt. Recovery from prolonged instability and player-directed wartime balance are open. Seed 101 without additional recruitment ended with zero soldiers both before and after the change. Total force differences include combat and other changes and cannot be read as exact desertions.

The Node suite passed 944 tests. The final monthly briefing checks passed the focused 29 arrears, budget and recon tests and 8 report tests. tools/army-morale-browser-smoke.mjs advanced an indebted Caesar save with trade paused through reload on English desktop and Simplified Chinese mobile. Both showed 252 departures across the army in the monthly briefing, with XIII falling from 7,200 to 7,056.
