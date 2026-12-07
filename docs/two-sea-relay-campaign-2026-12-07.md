# Two-sea convoy relay, 7 December 2026

## Reproduced route failure

The Senate can move a 5,200-man army from Brundisium to Patrae and then to Ephesus on its initial 6,000-capacity Adriatic transport fleet. Each friendly landing docks the same fleet. Before this change, the grand route planner returned no route from Brundisium to Ephesus because it required the fleet to be already docked at Patrae while planning the second leg. In a deliberately exposed Senate–Egypt war, the western Senate army therefore stayed in Italy while the fleet left on optional orders.

## Repair

The campaign route planner and AI path search now track a convoy that has just reached a friendly port. They permit another sea leg from that port, while a land leg leaves the convoy behind. Initial embarkation still requires an actual ready fleet with enough capacity, crew, hull and supplies. Each later embarkation rechecks the real fleet and pays the normal 8-treasury fee; naval combat, port loss or insufficient funds can still interrupt the planned route. The fleet AI holds usable lift at an embarkation harbor while a reachable field army makes its inland approach to a separate land-war front. This staging choice uses known ownership and friendly units, not hidden enemy troop counts.

The atlas route preview now states the number of sea legs and their estimated total fee in English and Simplified Chinese. A two-leg order displays 16 treasury, paid 8 at each embarkation.

## Evidence

- In a controlled Senate–Egypt war with `t087` and `t090` held by Egypt, the older AI left the Italian army unmoved through a 28-month trace. The repaired AI began its land approach in month 1, kept the ship at Brundisium through month 8, embarked in month 9, reached Patrae in month 11 and began the second crossing. A 36-month version with save upgrades every eight months reached the eastern theater without breaking the army–fleet link.
- A player-controlled Senate army received a single Brundisium → Patrae → Ephesus order. The first 8 treasury was paid on issue; the same fleet carried the second leg and docked at Ephesus after six months, including a mid-voyage save upgrade. Without the initial fleet the route was correctly unavailable.
- The actual English/Chinese browser flow ordered the march in the campaign view, saved and reloaded in the atlas, completed both sea legs, and inspected the two-language 16-treasury preview. It reported no page or local-asset errors. The full grand browser smoke and all 893 rules passed; 241 focused campaign/naval rules passed after the final cost-preview change.
- Three ordinary 120-month AI observer seeds completed with 1, 1 and 0 outward troop voyages and no broken convoy links. Three 360-month development observer seeds completed with periodic save upgrades. Their altered land, war and treasury outcomes are divergent strategic futures, not a controlled balance gain. The Senate still amassed 5,511–6,030 treasury across those three futures.

## Limits

These are game-scale maritime corridors, not claims that the exact 49 BCE voyage is documented. The controlled case proves the fleet and army can act together; natural opening voyage frequency did not rise in the three sampled seeds. Broader naval strategy, convoy interception, postwar fiscal balance and player-directed multi-theater warfare still need further testing.
