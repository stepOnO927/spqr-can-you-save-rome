# Multiple squadrons off Ravenna

The harbor used to disclose the location of another squadron still sailing from Biscay if a different fleet already blockaded the target. Harbor sightings now require the same location, hostility and operational readiness as the actual blockade calculation. The harbor cannot read an incoming squadron's orders.

The AI formerly compared every reported enemy squadron separately against its own strength. It now adds reported warship upper bounds for distinct hostile contacts in **the same sea zone and month**. It uses the highest of these monthly totals in the existing report window. Pursuit uses two months and the existing sailing deadline. Route planning and harbor defense use four months. Legacy reports lacking a warship breakdown retain their total ship estimate. This is a conservative risk estimate. It can overstate the threat from several small merchant convoys.

The estimate affects pursuit, joint interception, pursuit reassessment, transport danger, embarkation staging, raids, blockade targeting and sorties. Hidden current positions and ship counts do not enter this calculation.

## Five-year paired trials

Run `node tools/paired-blockade.mjs` for seeds 29, 503 and 2027. This prepared Senate scenario replaces the starting Adriatic fleet with seven fully crewed triremes. They blockade Cisalpine Gaul in one squadron or two squadrons of four and three. The opening order is the only player intervention. The game runs 60 months with annual JSON reloads. Splitting the fleet may also change upkeep and weather exposure.

| Seed | Split force before fix, first sortie | Battles involving Caesar's Adriatic fleet before → after | Final hull before → after | Months in debt before → after |
| --- | --- | --- | --- | --- |
| 29 | 1 | 2 → 0 | 39 → 88 | 0 → 8 |
| 503 | 1 | 3 → 0 | 10 → 100 | 6 → 0 |
| 2027 | 1 | 2 → 0 | 28 → 100 | 4 → 0 |

With the previous rules at 2422ffb9, Caesar stayed in harbor against the single squadron in all three runs. After the change both formations produced ten months of blockade and no defensive sortie. In seed 29 the old sortie had broken the blockade after a month. Preserving the fleet there came at an economic cost.

For the ordinary opening, set SPQR_BLOCKADE_MONTHS to 60 and run `node tools/player-naval-blockade-campaign.mjs`. All three campaigns retained one month of blockade, one battle and seven active Caesarian warship fleet-months. The recorded ordinary campaign outputs matched across the naval rules from e483bbc9, 2422ffb9 and this change. The prepared scenario outputs also matched between the two earlier versions. The split-fleet error predates the change to estimate intervals. These trials cover a single theater.

## Regression routes

- `node --test test/patrol-response.test.js` exercises independent sighting dates and zones, neutral traffic, hidden positions, delayed intelligence, joint interception, transport and distant blockade orders.
- Set SPQR_BLOCKADE_PAIR to 1 and run `node tools/hold-browser.mjs` with Chrome and Playwright. The prepared split fleet enters through save upload. English desktop and Chinese narrow-screen checks reload after the first month and inspect the two harbor reports and the defender's port over three turns.
