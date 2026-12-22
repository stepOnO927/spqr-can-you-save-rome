# Peace tax review

A grand-campaign AI with no active war reviews normal taxation in January. It needs at least 600 in cash and a projected monthly surplus of 10 under low taxation. The forecast uses the game's existing budget, including the loss of tax-farming revenue. Low taxation then uses ordinary settlement rules for income, satisfaction and loyalty.

At the next AI review, a war, reserves below 300, or a surplus below 3 restores normal taxes. Different entry and exit thresholds let the court spend on projects without immediately reversing the cut. Only an AI-initiated cut is reversed. Explicit tax orders clear the marker. Old saves without the marker keep their rate and the player remains in control. All thresholds are gameplay choices.

## Twenty-year comparison

Run `node tools/late-peace-cohort-audit.mjs --count=3 --months=240` on 54cb5494 and this revision. Parthia observes while both Roman courts act. Save migration runs every 24 months. Values refer to the Senate after 240 turns.

| Seed | Original gold | Workshop experiment | Tax review gold | Monthly surplus before / after | Land before / after | Field troops in thousands before / after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 29 | 5752 | 5752 | 1862 | 49 / 24 | 82 / 82 | 19 / 19 |
| 503 | 6757 | 1545 | 2958 | 50 / 28 | 77 / 77 | 13 / 13 |
| 2027 | 6357 | 1434 | 2902 | 47 / 27 | 77 / 77 | 13 / 13 |

The discarded experiment stopped optional peacetime workshop starts once monthly surplus reached 25. The three courts ended with 30, one and two workshops. The tax review preserves all 30 in each case and returns some income to taxpayers. Gold still increased between turns 180 and 240 in all three runs. These samples provide no evidence that very long campaigns reach a steady treasury.

All 15 opening records from `node tools/early-front-cohort.mjs` matched the baseline including war length, winner, repeat orders and battle counts. The Senate still won seven openings, Caesar one and seven remained unresolved at 24 months.

Run `node --test test/peace-tax.test.js` for the forecast boundary, human discretion, war and cash exits, reloading, and paired settlement effects.
