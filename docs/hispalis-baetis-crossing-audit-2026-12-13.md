# Hispalis: Baetis embarkation audit · 13 December 2026

## Source limit

[Strabo, *Geography* 3.2.3](https://beta.perseus.tufts.edu/urn:cts:greekLit:tlg0099.tlg001.perseus-eng4:3.2/) reports substantial merchant traffic up the Baetis to Hispalis and smaller craft farther upriver. The same chapter warns that estuary tides could be dangerous. This is later testimony, not an itinerary or surveyed 49 BCE channel. [Cabrera Tejedor's Oxford port study](https://ora.ox.ac.uk/objects/uuid%3Ac0e09727-74a7-4a0d-8bf0-afdddfdc649b) investigates the port from 45 BCE onward, so its later material cannot be treated as a verified harbor layout at the campaign opening. No source found establishes that a whole 5,200-person army could embark at Hispalis in 49 BCE. The game edge is therefore an optional, explicitly uncertain operation.

## Route and map

- Hispalis (`t062`) gains one army-scale sea edge to Tingis (`t109`), a 214 km schematic Baetis and Atlantic crossing. The existing Hispalis–Gades land connection remains a land route.
- Nine initial segments follow the bundled modern Natural Earth Guadalquivir line, sampled no farther than 1.32 km from it. Four lower-estuary segments are schematic, accounting for about 35 km of modern land-mask overlap. Total route overlap with the modern land mask is about 98 km. The rest passes the ordinary open-water geometry audit. Neither modern river nor modern shoreline is asserted to match 49 BCE.
- The selected-route preview uses teal dashes for the river and estuary, gold dashes for open sea, and a bilingual uncertainty note. This prevents the former all-gold overlay from suggesting a ship sailed straight over dry land.
- The route builder preserves this named river path during a full sea-grid rebuild; the automated sea-water solver cannot generate an inland river.

## Gameplay verification

`node tools/audit-sea-routes.mjs` reports 44 sea edges and zero invalid routes, including the independent river-offset and estuary-length checks. The focused naval rules cover missing transports, two actual transports, a three-month embarkation order, save upgrade and landing at Tingis. `node tools/hispalis-crossing-browser-smoke.mjs` issues the route through the real atlas in English and Simplified Chinese, checks the two route styles, a 390-pixel warning, an actual fleet order, mid-voyage save/load and landing. Same-camera captures are under ignored `outputs/hispalis-crossing/`.

The browser then previews the reverse Tingis–Hispalis course and checks that the gold and teal segments reverse order. Focused naval rules passed 196/196; the full suite passed 909/909. `node tools/hispalis-route-paired-futures.mjs` compared three matched 120-month AI futures, with annual save upgrades, against the exact same routes with this new edge removed. All three complete-state hashes match after excluding random museum run IDs. This means the new crossing did not alter those three observer histories; it does not prove neutrality in other seeds or human-directed wars.

This validates a single optional crossing. It does not settle the historical 49 BCE estuary, the feasibility of moving that whole force, the remaining Burdigala/Narbo/Arelate embarkations, human naval balance or the requested whole-map art direction.
