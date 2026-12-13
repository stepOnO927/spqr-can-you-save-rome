# Phase XIV active-war research runway audit — 13 December 2026

## Reproduction

Three Standard Caesar automated-player routes used seed 101, the Italian front, legion link-up, inland corridor, fleet shelter, safe routing and strategic retreat. Only the optional development policy varied. The orders use visible control, own resources and dated reconnaissance reports. This is a scripted stress test, not a human balance verdict.

| Development policy | End date | Outcome | Final territory | Final treasury / food | Paid development orders |
| --- | --- | --- | ---: | ---: | --- |
| No investment | 45 BCE / month 2 | Defeat | 2 | −67¤ / −35 | None |
| Food first | 46 BCE / month 5 | Defeat | 12 | −100¤ / −49 | Water Control research; one irrigation |
| Cash first | 44 BCE / month 3 | Defeat | 0 | −100¤ / −100 | Craft Workshops and Water Control research; one workshop |

The food-first route's first inspected monthly budget had roughly 9¤ tax, 11¤ army upkeep and 10¤ active navy upkeep. Its projected cash balance was −13¤ per month. By 48 BCE / month 7, the fleet was in reserve and navy upkeep had fallen to 2¤, but shrinking holdings and continuing army costs left a −5¤ monthly balance. Food was also in deficit. One workshop or irrigation project could not erase losses caused by the war and changing territory. The different orders change the simulated future, so the three outcomes are not clean estimates of a building's causal combat value.

## Fix

The development screen already showed treasury and runway **before** buying research. A player choosing Water Control in the Caesar opening would see 180¤ with a −13¤ monthly balance, about 14 months of runway, yet the 24¤ fee immediately leaves 156¤, about 12 months at that same balance. Available research cards now show this post-fee treasury and runway in English and Chinese. The note explicitly excludes later building or policy spending and says income may change. It uses the actual quoted research fee and current national budget; rendering does not spend funds or reveal enemy information.

The existing Phase XIV browser forecast checked the older, −1¤ monthly Parthian Arrow Supply Trains upkeep. That doctrine was rebalanced to 1¤ upkeep earlier; the browser expectation now checks the current +1¤ balance after adoption instead of insisting on the old deficit.

## Verification and remaining work

The development rule test compares the displayed post-fee amount with an actual paid research order. All 907 rules passed. The 1440-pixel desktop and 390-pixel phone browser forecast checks the same card in both languages in both campaign and atlas views; the phone route opens the actual card before checking visible text. Broader long-war economic balance remains open: these routes all lost, and the already observed 30-year peace treasury growth cannot justify a general revenue reduction while this active-war route is short of cash and food. Further matched player decisions and court combinations are needed before changing production or upkeep.
