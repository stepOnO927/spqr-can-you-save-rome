# Phase XIV: civic stability and source identity audit

## Finding and rule change

A paid Senate development route researched 20 ideas, adopted 15 and expanded all ten additional category slots by month 120. With identical seeds and otherwise unchanged orders, the active-idea route reached 100 national stability in all three futures. The positive `stability: 1` effects on Cultural Accommodation and Civic Education were applied **every month**, even when Cultural Accommodation had no eligible different-culture province. That contradicted Cultural Accommodation's local support gate and made sustained unrest too easy to erase.

Cultural Accommodation now retains its quarterly satisfaction lift in owned different-culture provinces with integration at least 45. Its national stability lift is **one per quarter only while at least one such province exists and stability is below 80**. Civic Education's national stability lift is also one per quarter below 80. The two ideas keep their previous research/adoption prices, one and two treasury monthly costs respectively, and Civic Education keeps its research discount. Their displayed effects and encyclopedia context now state the limits in English and Chinese. Old saves keep the same idea IDs and derive the revised effects after loading. The engine and budget share one home-culture table to avoid treating a province as eligible in the local update but ineligible in the national forecast.

| Standard Senate seed | Paid route stability at month 120, before | After | After treasury | After territory count |
| --- | ---: | ---: | ---: | ---: |
| 101 | 100 | 80 | 473 | 39 |
| 503 | 100 | 80 | 421 | 53 |
| 2027 | 100 | 80 | 355 | 53 |

The paired route uses actual paid research, adoption, slot expansion and biennial save upgrades, but leaves army orders to the player. Its treasury and territory totals were unchanged by this rule correction in these three seeds. A passive no-development comparison finished month 120 at stability 56, 28 and 56 respectively; that is a different investment strategy, not an isolated estimate of either card's value. This does not establish long-run military or whole-tree balance.

The same routes were extended to month 360. Paid-route stability changed from 100/100/100 before the correction to 80/79/80 afterward. Territory counts and treasuries were again unchanged in these seeds. Funded treasuries still reached 1,903/3,052/3,483 by month 360, while the deliberately undeveloped player route accumulated much more. The new ceiling repairs the unbounded *stability* return from these two cards; it does not solve long-run cash accumulation or prove that an active military campaign can fund the same loadout.

## Source audit repair

The top of `TECH_SOURCE_AUDIT.md` still described the 6 December Pompeii Archaeological Park Antiquarium link as the current player-facing link. A 7 December real-browser check had changed three cards to [Pompeii Online's Basilica account](https://www.pompeionline.net/en/buildings-and-places/regio-viii/basilica-viii-1-1) after the park page served a block screen. The accessible card link describes a later-second-century Basilica, civic and judicial use, and Campanian trade contacts; the [official Antiquarium page](https://pompeiisites.org/en/pompeii-map/antiquarium/) remains independent background for public building and trade in that period. The audit now identifies the actual card link and the dated reason for the substitution. No source URL or historical episode was changed in the game in this pass.

`node tools/audit-development-source-ledger.mjs` checks all 84 material and idea cards against their individual rows in `docs/historical-card-audit.md`, detects missing or duplicate card rows, stale current URLs and unknown IDs. The present ledger has 89 rows: all 84 cards plus five separate building notes. Every current card URL matches its ledger row. This is a source-identity check, not a new passage-level validation of all 84 claims or a live-network accessibility guarantee.

## Verification

- Direct quarter-boundary and real `tick` comparisons cover Cultural Accommodation with and without a qualifying province, its 80-point ceiling, Civic Education's cadence and paid upkeep.
- `node tools/idea-catalog-paid-sweep.mjs` completed all 50 paid idea and save paths with 100 bilingual cards.
- `node tools/audit-development-effect-wiring.mjs` found all 68 displayed effect keys referenced, including the two new bounded stability effects.
- `node tools/development-reference-browser-smoke.mjs` checked the two revised cards on 1440 px desktop and 390 px phone in both languages, with no page errors or missing local assets.
- `node tools/grand-browser-smoke.mjs` passed the complete campaign and atlas browser route after the entrance asset version changed.
- `npm test` passed 906/906.

Remaining work includes active military and building-investment comparisons, other policy interactions, historical picture review, source passage checks beyond URL identity, and player-directed long campaigns.
