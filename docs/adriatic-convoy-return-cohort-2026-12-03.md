# Adriatic convoy interception cohort — 3 December 2026

The Senate AI was given a genuine sea crossing from southern Italy toward Caesar-controlled Illyricum. An opposing Caesarian squadron followed the normal naval turn rules. The counterfactual changes Illyricum's owner and the Senate army's starting position; it is a transport stress test, not a historical opening or a faction balance estimate.

The 12-seed, 120-month strong-opponent variant enlarged the opposing war fleet to four quinqueremes and two triremes with 1,500 sailors. Every campaign had one or two naval battles and five to twelve land battles. Fourteen defeated troop convoys retained their boarding link, carried survivors back to the still-friendly Italian port on the next turn, and allowed later land orders only after disembarkation. The 252 JSON save upgrades retained every active army/fleet voyage and report ID. There were no missing assigned transports. All 12 civil wars ended in Senate victories, but the changed strategic setup and subsequent land campaign make this unsuitable as a general win-rate comparison.

Three 36-month seeds with the ordinary AI fleets, and three with an extra Caesarian intercept order, also completed their troop returns. The ordinary-fleet variant is not an enemy-free control: Caesar's normal AI can still produce naval battles.

The audit runner now checks the key return invariant at the instant an intercepted transport is reported: surviving troops remain aboard, the ship has a return order linked to that army, and disembarkation occurs at the same friendly port where it docks. Each save upgrade checks that the report IDs, army move and fleet order survive unchanged. These checks cover a same-zone Adriatic crossing. Multi-zone voyages, human-paced naval war, river/estuary embarkation and variable pirate/political events remain open.

Reproduction: `node tools/ai-amphibious-campaign-audit.mjs --seeds=12 --months=120 --strong-hostile-sea`. The local JSON output is ignored by Git under `outputs/ai-amphibious-strong-12x120.json`.
