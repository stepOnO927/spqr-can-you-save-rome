# Isolated granary transfer and drawdown audit — 13 December 2026

## Reproduction

A Standard Senate campaign, seed 503, put the 6,700-man Spanish army in captured Lutetia (t037) while Caesar still held the land corridor to Senate ports and cities. Army supply was 18%. A paid granary cost 18¤ and took three turns; the state had well over 30 food. Before this fix the completed, empty granary received two national food through enemy-held land on the following settlement. The new local supply source raised army supply to 100% and stopped the monthly isolated-force loss. A second pre-stocked trial found that local grain stayed at two forever while the army remained fully supplied.

## Rule correction

National deposits and shortage withdrawals now require an owned land route to an owned town or port, or an owned town or port at the store itself. An isolated granary or supply depot can still feed a force from grain genuinely staged there before the corridor closed. At the end of each turn that field force consumes one local food per 3,000 soldiers or part thereof; the ordinary national army upkeep still applies. A warehouse keeps its normal storage role and does not become a field-supply source. Captured reserves stay in the province. Existing save fields and the one-time old-save grain migration are unchanged.

The construction panel warns in English and Simplified Chinese before paying for a disconnected store; a stocked store displays its isolated garrison consumption. The drawdown is scheduled at the monthly supply check, then deducted after movement and combat. A force cannot get the benefit and dodge the cost by leaving the camp later in the same turn. This is a game logistics rule, not a claimed Roman historical ration.

## Controlled result

The same eight-month scenario ended with 4,084 men, 28 morale and 18% supply both without a project and after paying for an empty isolated granary. The new granary completed in month three but its local reserve stayed at zero. A separate pre-stocked granary opened at 100% supply with two real local food. It protected the 6,700 soldiers for one turn, then depleted to zero. At month eight it had 4,345 men and 18% supply. The difference from the unstored case reflects one turn of protection, not endless free food. The paid construction, stored-grain drawdown, bilingual panel and save reload have focused rule coverage; `tools/isolated-granary-audit.mjs` reproduces the comparison.

All 916 rule tests, the bilingual isolated-order browser check and the grand browser smoke passed. A matched seed-503, Standard, 240-month paid coercive Senate route with six save upgrades retained its previous 66 regions, 634¤, 31,859 soldiers, 15 battles and 98 reinforcement orders; that route did not stage grain in a disconnected forward store. The test isolates an already captured province. It does not prove that a player can cheaply stock Lutetia before an actual siege. Sea convoys, blockaded ports, historical road precision, region harvest and the wider Senate campaign economy need separate balance checks.
