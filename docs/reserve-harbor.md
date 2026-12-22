# Reserve harbors and rebuilding

## Decisions

The ordinary Parthian observer opening with seed 29 exposed a loop after Caesar lost his first harbor. The Adriatic squadron ordered a blockade on turns 7, 9 and 11, each time followed by a return. The nearest harbor, Aquileia, bordered hostile territory and had no garrison. A trial that only prevented repeated sorties left the squadron in a port that subsequently fell. That trial lowered the minimum treasury from −35 to −37.

A displaced reserve operating at a loss now seeks another port when there is no nearby reported threat. A budget recall checks for a non-blockaded rear port if the closest available harbor is on an enemy land frontier without a stationary friendly force of 1,200. This uses territorial control, friendly strength and blockade information. No hidden enemy army or fleet positions are queried. The longer route must leave at least 40 supply on a conservative eight-per-turn estimate, include the docking turn and fit the current operating budget. Future battles, spending and losses can still alter that budget. A shortfall or a protected harbor favors the short trip.

At destination the existing reserve action still costs morale. An outnumbered court facing a small deficit may also lay up an optional squadron if that saves enough to balance its books and the levy buffer is at risk. A quiet peacetime shipyard skips the annual light warship order when a combat fleet is idle, in reserve or mobilizing. A pending warship order also prevents redundant routine expansion. Transport construction and urgent blockade responses retain their own checks.

## Checks

Run `node --test test/reserve-harbor.test.js`. The seed 29 squadron sails four zones to Massilia, stays on active upkeep during transit, survives a reload, then docks and enters reserve in month 12. Other branches check supply, money, a garrison, an actual dated warning, player control, routine shipbuilding and small operating losses.

Run `node tools/reserve-harbor-audit.mjs` for the three 180-month trials. Repeat with the same audit file in a checkout of 81e775ee for the baseline. Parthia gives no orders. Each branch reloads a JSON save every 24 turns. The month-end figures include the consequences of AI decisions and changes to the subsequent course of the wars.

| Seed | Caesar minimum cash | Months below zero | Caesar buildings at 180 | Caesar net at 180 | Caesar treasury at 180 | Senate treasury at 180 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 29 | −35 → −1 | 11 → 1 | 36 → 55 | 19 → 22 | 112 → 85 | 1240 → 1493 |
| 503 | −31 → 4 | 10 → 0 | 40 → 54 | 20 → 22 | 115 → 97 | 879 → 2549 |
| 2027 | −24 → 5 | 7 → 0 | 49 → 69 | 22 → 26 | 104 → 105 | 2738 → 2939 |

Months below zero count end-of-turn treasury balances. The older contact cohort's negativeCashMonths counter should not be used as a substitute for that measure. Net is projected recurring income less expenses, excluding discretionary purchases.

| Seed | Sites held, Caesar / Senate | Monthly tax | Land army upkeep | Naval upkeep |
| --- | ---: | ---: | ---: | ---: |
| 29 | 22 / 82 | 7.6 / 84.2 | 2.7 / 33.1 | 2 / 20 |
| 503 | 23 / 80 | 9.1 / 82.7 | 4.5 / 23.3 | 2 / 18 |
| 2027 | 21 / 83 | 7.6 / 84.9 | 2.7 / 25.7 | 2 / 17 |

All observations in the second table are at month 180, with Caesar first. Lower early debt and more completed buildings did not close the cumulative wealth gap. In seed 503 the Senate held 80 sites instead of 67. War and occupation diverged, so the extra treasury cannot be attributed to savings on ships alone. The 390-pixel harbor loss browser check also verified the English and Chinese warning, a single event and a single naval report through reload.
