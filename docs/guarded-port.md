# Supplying a peacetime port guard

In the grand campaign observed as Parthia with seed 29, Caesar's Italian force fell from 7,200 to 2,940 after the fighting in northern Italy. The Senate took Cisalpine Gaul in month 6. By month 24 the remaining ports supplied troops at 68%. The December muster requires 80%. National food alone could never make those ports eligible.

## Decisions

A court below its field force guideline can now order a granary in an unguarded coastal theater if no qualifying muster base exists. It needs peace, stability 45, food 60, manpower 6,000, treasury 66, monthly cash surplus 7 and food surplus 4. A site must meet the usual loyalty and construction rules, lack an established supply connection and have at least 68% operational supply. A national food emergency still comes first. Another granary or depot already under construction prevents this order.

A completed but empty store does not provide the supply boost. The ordinary settlement must move real food from national reserves. A stocked port with no guard may then qualify for one December levy before discretionary spending. The budget checkpoint of 108 covers the base price of one levy, two additional levy costs and twelve months of rounded upkeep. It is a check at decision time. Subsequent civil orders can still spend cash. Normal supply, loyalty, food and manpower checks apply. The general 300 cash threshold remains in effect for the ordinary later muster. All factions use the same rules.

## Fifteen-year comparison

Run `node tools/reserve-harbor-audit.mjs` at 6d2ae240 and with the new rules. Parthia takes no actions. The simulation reloads every 24 months. Values below compare month 180.

| Seed | Caesar field strength | Sites | Buildings | Monthly net | Treasury | New guard |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 29 | 3000 → 6000 | 22 → 22 | 55 → 55 | 22 → 26 | 85 → 109 | Massilia |
| 503 | 4900 → 4900 | 23 → 23 | 54 → 54 | 22 → 22 | 97 → 97 | None |
| 2027 | 3000 → 6000 | 21 → 21 | 69 → 47 | 26 → 20 | 105 → 116 | Burdigala |

Both guard ports had 24 stored grain and full supply. In seed 503 at month 179, monthly food surplus was 3 and treasury 75. Its unchanged force was consistent with the funding checks. Seed 2027 ended with fewer completed buildings and less monthly surplus. The changes affect later decisions, so these differences include the ensuing campaign. No Italian territory was regained through the new rule alone.

Run `node --test test/guarded-port.test.js test/peace-guard.test.mjs` for construction costs, storage, local supply, reload and funding boundaries. With `SPQR_PORT_GUARD=1`, `node tools/workshop-browser.mjs` imports a prepared Senate observer save with a demilitarized Caesar, three workshops and 155 cash. The English desktop and Chinese mobile runs load the active project, advance through December and inspect 10 stored grain and a 3,000-man garrison in the save. This inspection does not expose foreign stocks in the game.
