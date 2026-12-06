# Ordinary-resource Senate amphibious campaign: ten-year naval audit — 6 December 2026

Two 120-month Standard Senate campaigns used the actual atlas controls and the ordinary opening treasury, troops and ships. The shared opening ordered the Senatorial Adriatic squadron from Brundisium to Ariminum, embarked the 5,200 Italian levies for friendly Iader, scouted Caesarian Aquileia and then attacked it by sea. No army, ship, treasury, territory or enemy order was injected into either run. The campaigns differed at month 9: one ordered Adriatic patrol and later escorts, and the other blockaded the Caesarian port at Ravenna twice. The fixed opening and deterministic simulation make the routes reproducible, but these are two policies in one opening, not independent random samples.

| Actual campaign result at month 120 | Patrol and escort | Ravenna blockade |
| --- | ---: | ---: |
| Accepted player actions, including embarkation and reconnaissance | 19 | 18 |
| Months Ravenna was actually blockaded | 0 | 18 |
| Merchant cargo delivered | 96 | 76 |
| Land battles recorded | 4 | 5 |
| Naval battles recorded | 0 | 0 |
| Levies still at Senatorial Aquileia | 3,341 | 3,519 |
| Senatorial squadron hull | 84% | 54% |
| Caesarian Adriatic squadron in reserve, checked months 6–120 | 115/115 | 115/115 |
| Page exceptions or missing local assets | 0 | 0 |

The scouts produced a dated report before the attack. Aquileia was captured and remained Senatorial after ten years, while later land battles reduced the garrison. Both routes switched to Chinese at month 12 and back to English at month 24. Manual saves were restored at months 18 and 60; naval report counts and campaign dates survived each reload. The patrol route returned the squadron to port after escort supply reached 28%, and supply recovered to 100%. The blockade route likewise made return trips and repaired or supplied at port. Both campaigns continued to month 120 without a terminal result or achievement reveal.

The blockade was more than an accepted button click: `isPortBlockaded` was true for 18 monthly simulation states. It did not compel a naval fight. In both policies Caesar's Adriatic squadron remained in reserve throughout the 115 checked months. On the blockade route its treasury was 8¤ at month 18, 27¤ at month 24, and −3¤ at month 48; the projected monthly net was negative or zero at those checkpoints. The naval AI requires operating cash before mobilizing. These observations fit a fiscally constrained reserve decision, but they do not establish that every difference in cargo or treasury was caused by the blockade: the diverging orders also change subsequent simulation choices. The blockade route delivered 20 fewer cargo units over the ten years and ended with lower squadron hull, both outcomes to consider in future balance work.

A separate ordinary-resource Senate route with future seed 49049 did produce a real hostile fleet battle in July 41 BCE, with hull and sailor losses on both sides; see [three-seed naval pressure](senate-naval-three-seed-pressure-audit-2026-12-05.md). These two new routes test an amphibious land offensive and sustained player naval orders, not the frequency or balance of ship combat across seeds. Broader player-directed naval pressure and the strategic value of a long blockade remain open.

Reproduce from the repository root with `SPQR_AMPHIBIOUS_MONTHS=120 node tools/senate-natural-amphibious-browser-play.mjs` for patrol/escort, or set `SPQR_AMPHIBIOUS_BLOCKADE=1` as well for the blockade route. On PowerShell, set the environment variables with `$env:SPQR_AMPHIBIOUS_MONTHS='120'` and `$env:SPQR_AMPHIBIOUS_BLOCKADE='1'` before invoking Node. The script writes detailed local JSON under ignored `outputs/senate-natural-amphibious/`.
