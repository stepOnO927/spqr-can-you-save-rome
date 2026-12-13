# Narona's Neretva approach: source and gameplay audit

## Historical and geographic basis

[Manenica's archaeological survey](https://hrcak.srce.hr/index.php/en/clanak/150399) describes navigable vessels reaching Narona and sea-borne logistics in the second and first centuries BCE. It also describes changes to the river mouth and channel. [A study of Adriatic sailing routes](https://publicacions.iec.cat/repository/pdf/00000509/00000096.pdf#page=302) connects Dyrrhachium to east-Adriatic coastal movement toward Narona and a Neretva river approach. These sources justify a **possible operational connection**, not a documented direct 49 BCE mass landing, fixed sailing duration, or reconstructed ancient waterline.

The game now connects Narona (`t073`) to Dyrrhachium (`epirus`) with a 274 km schematic sea corridor. Its generated waypoints stay on the bundled modern water mask except for approximately 16 km near Narona's fixed settlement anchor. That endpoint exception represents an ancient navigable river whose course differs from the modern generalized shoreline. The open-water portions retain the normal 2 km maximum inland tolerance; the special tolerance is restricted to this named endpoint. The existing Salona–Narona land road remains.

The army path carries `ancientRiverApproach: 'Neretva'` metadata into the bilingual order preview. English and Chinese both state that the approach is schematic and the 49 BCE channel and large-force landing capacity are unresolved. The link uses the existing transport-capacity, fleet availability, travel-time, save and landing rules. It grants no free voyage or guaranteed outcome. Five of 53 tagged ports still lack an army sea edge: Burdigala, Narbo, Arelate, Hispalis and Pelusium. Each requires separate historical and map-mask review.

## Verification

| Check | Result |
| --- | --- |
| `node tools/audit-sea-routes.mjs` | 42 sea edges; zero invalid open-water routes |
| `node tools/audit-land-routes.mjs` | 190 land edges; zero offshore routes |
| `node --test test/naval.test.js` | 194/194 pass; Narona needs real transports and survives a mid-voyage save upgrade |
| `node tools/narona-crossing-browser-smoke.mjs` | Real atlas order, English/Chinese uncertainty note, readable note color, 390 px layout, mid-voyage manual save/reload and actual landing pass; no page errors or missing assets |
| `node tools/sea-crossing-browser-smoke.mjs` | Existing Ostia–Utica and Olisipo–Gades crossings still pass |
| `node tools/offline-atlas-smoke.mjs` | MapLibre, 121 settlements and terrain detail load offline |
| `npm test` | 904/904 pass |
| `node tools/natural-naval-contact-cohort.mjs --months=120 --count=15` | All fifteen 120-month ordinary-resource futures complete; the war-month pattern and two seed-2027 merchant-fleet battles match the immediately preceding fifteen-future audit |

The new browser smoke writes English desktop and Chinese desktop/390 px screenshots under `outputs/narona-crossing/`; that generated folder is intentionally outside version control. The previously dark route-detail text on the dark command panel is now a light parchment color; screenshots confirm it is legible in both languages. The fifteen futures are AI-versus-AI observations. The 13 December baseline documented war months and fleet encounters, but did not preserve its full per-seed terminal states, so this comparison cannot claim exact outcome parity. An older 8 December output is not a valid same-build baseline because intervening rules changed. The matching documented war and fleet pattern is useful regression evidence, but it does not establish human campaign balance, maritime economic weight or historical route capacity.
