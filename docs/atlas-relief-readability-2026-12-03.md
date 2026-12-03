# Atlas relief readability pass — 3 December 2026

The paired 1440 × 900 atlas views showed that the whole basin had weak mountain separation from the pale lowlands. At Italian regional scale, the source contours existed but faded into the soft DEM shading. The sea/land mask and coastline were already correctly aligned.

This pass raises the existing public-domain Natural Earth shaded-relief opacity on the basin overview from 0.15–0.22 to 0.30–0.32. At the transition to detailed DEM, it fades to 0.18 and then zero. The local Italy view now introduces its existing Mapzen-derived elevation color at zoom 7 instead of waiting until zoom 7.3, and the 250–1500 m contour lines have a modestly stronger opacity. No elevation, coastline, historical border, water-depth, or control data changed. The sea still overlays terrain at every zoom.

The paired screenshots in `outputs/atlas-sea-engraving-review/` cover the basin, Italian close view and Adriatic. At native screenshot size the Italian Apennine lines are more legible; the reduced-size whole-basin view shows a stronger but still quiet regional relief. The changes are visual and do not establish that the whole map meets the requested art direction. Historic shore reconstruction and the remaining regional terrain and low-end-device reviews are still open.

Verification: `node tools/atlas-sea-engraving-review.mjs` passed in terrain, political, military and maritime modes, with an Italian and Adriatic view and a 390-pixel Chinese maritime view. The script checked that decorative sea marks remained inside the ocean mask, disappeared at local zoom, and produced no missing assets or browser errors.

`node tools/offline-atlas-smoke.mjs` loaded all 121 settlement anchors through local zoom 8–9 without missing relief assets. `node tools/mobile-map-touch-smoke.mjs` passed touch controls, English/Chinese selection, map modes, menu, save and load.
