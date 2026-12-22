# Rallying after a lost position

In the observed opening, XIII returned to Cisalpine Gaul with 2,940 troops. Its current battle report estimated 6,000–11,500 in northern Italy. The normal four-month review was too late for the counterattack.

An AI defender losing at least half its force in a territory loss may now order one month of regular reinforcements at a neighboring friendly city or port. The surviving column must have a current, undisputed report of its own. Local troops and next-turn arrivals count against the reported lower bound. This is a fresh report of a nearby enemy, not knowledge of the next enemy order. An approaching column may go elsewhere.

The budget test requires at least 6,000 manpower and leaves room for a second levy and six months of projected operating shortfalls. The existing order charges 24 cash, 6 food, 3,000 manpower and local loyalty. Recruits dilute veteran morale. The returning force holds through arrival and stays if it is the sole defender repelling a counterattack, with a month to secure the position. Ordinary preparation limits apply.

After consecutive unsuccessful assaults on the same target, a column losing at least 20% in the latest attempt avoids an immediate third unsupported assault. Below 45 morale it can march to an adjacent supplied friendly port or city. It pays ordinary movement time.

## Verification

Run `node --test test/field-rally.test.js test/front-reserve.test.mjs test/reserve-harbor.test.js`. The harbor-loss fixture now uses seed 503 because seed 29 held the base in turn six. The sortie check compares the same 79 treasury with and without a warning and separately tests a poorer court.

With `SPQR_RALLY=1`, run `node tools/hold-browser.mjs` for a Parthian observer on English desktop and Chinese mobile. Both import an opening with seed 29, save the paid request, load, then advance twice. Strength progresses from 2,940 to 5,940 to 4,475 after battle. The script inspects the save, without revealing the opposing army to the player.

## Five-year comparison

Run `node tools/italian-rally.mjs` in both versions, copying the tool into the e222fac0 baseline. Parthia makes no orders. Both sides follow ordinary AI rules with annual save round trips. Values compare baseline → revised. Debt counts turns ending below zero for Caesar.

| Seed | First loss of Cisalpine Gaul | Months at war between the Roman sides | Caesar sites at 60 | Caesar troops at 60 | Debt months |
| --- | ---: | ---: | ---: | ---: | ---: |
| 29 | 6 → 19 | 10 → 58 | 22 → 11 | 3082 → 3000 | 1 → 7 |
| 503 | 6 → 6 | 10 → 9 | 23 → 24 | 4900 → 2735 | 0 → 1 |
| 2027 | 6 → 6 | 10 → 9 | 21 → 24 | 3000 → 2739 | 0 → 1 |
| 211 | 6 → 6 | 10 → 9 | 21 → 24 | 5412 → 2739 | 0 → 1 |
| 101 | 10 → 10 | 22 → 22 | 13 → 13 | 1759 → 1759 | 12 → 12 |
| 8191 | 8 → 15 | 10 → 22 | 21 → 19 | 3076 → 6501 | 6 → 6 |

The Senate held Rome at the end of all twelve runs. The timing change let Caesar hold the north longer in two runs. It did not reliably preserve his army. In seed 29 Caesar had 33 sites by turn 24 and only 11 at turn 60 with −19 cash. Longer war, territorial recovery and fiscal endurance remain open. A less selective trial calling for replacements after minor defeats produced 37 debt months in both 101 and 8191. It was discarded.
