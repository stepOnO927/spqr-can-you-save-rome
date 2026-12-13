# Eastern atlas native relief

The detailed atlas already bundled a contiguous 72-tile zoom-8 DEM rectangle across 33.75°–45°E and about 32°–42°N, but regional cameras here used the broader, softer terrain color. This pass registers that existing coverage as an early eastern terrain source. It appears only when the **entire** camera is inside the tile rectangle with a 0.25° margin; source-edge views revert to the broad terrain before a rectangular cutoff can enter the screen. No tiles, coastline, political outlines, settlement positions or gameplay rules were changed.

The first trial used the greener close-elevation palette and made the northern mountains more conspicuous but added an unnatural green cast. The accepted version uses the existing restrained regional palette. At the northern Mesopotamian and eastern Anatolian cameras, more of the real modern DEM ridge and valley structure is visible without changing the underlying beige cartographic tone.

| Broad terrain | Native terrain |
| --- | --- |
| ![Eastern interior before](images/atlas-east-baseline-2026-12-13.png) | ![Eastern interior after](images/atlas-east-native-2026-12-13.png) |
| ![Taurus-area terrain before](images/atlas-east-taurus-baseline-2026-12-13.png) | ![Taurus-area terrain after](images/atlas-east-taurus-native-2026-12-13.png) |
| ![Syrian coast before](images/atlas-east-coast-baseline-2026-12-13.png) | ![Syrian coast after](images/atlas-east-coast-native-2026-12-13.png) |

`node tools/atlas-east-native-relief-trial.mjs` checks all 72 tile files, compares three same-camera views with the layer on and off, verifies that Syrian coastal water stays visually separate from land, switches through Political, Military, Maritime and Terrain modes, tests the source-edge fallback and renders a 390-pixel Chinese view. The trial found no page errors or missing local assets. `node tools/offline-atlas-smoke.mjs` exercises all 121 settlement anchors at close zoom; the focused physical-map rules also pass. `node tools/mobile-map-touch-smoke.mjs` passed mobile touch, bilingual selection, map modes, menu, save and load. The locator miniature was briefly broken in the trial screenshots because the trial server returned SVG with the wrong MIME type; its route was corrected and the final screenshots show the working miniature. This was a test-harness defect, not a game asset defect.

The improvement is limited to cameras fully covered by these existing modern elevation tiles. It does not reconstruct ancient relief, vegetation, waterways or political geography. Large flat areas remain visually sparse, and broader cartographic art direction and physical low-end-device performance remain open.
