# Control and coast review

The political wash now follows 121 settlement control cells. The land mask keeps the open sea clear. Along shared edges each faction gets a stroke on its own side. Terrain mode removes the wash and retains the strokes. There is no inference from enemy units. Where cell vertices do not match, gaps can remain. These administrative cells are gameplay approximations.

Roma's plate can move west without moving the city. Check the Tiber and the nearby Tibur and Praeneste markers on a phone. Regional relief and the ink coastline should keep land legible at a wider scale.

The [Suez Canal Authority](https://www.suezcanal.gov.eg/English/About/SuezCanal/Pages/CanalHistory.aspx) dates the modern opening to 1869. Filtering river lines alone left a sea passage in the shoreline data. Three narrow cuts now cover that passage and clip its banks. Modern lakes remain geographic references. A pale seam may remain at close zoom. This does not reconstruct an ancient Nile canal or change naval routes.

## Repeat the review

- Run node tools/build-isthmus-cuts.mjs to regenerate the bundled geometry after a shoreline update.
- Run node tools/coast-review.mjs against the local preview at desktop and phone widths. Repeat with SPQR_SUEZ=1 for six views of the isthmus.
- Run node tools/political-land-wash-browser-smoke.mjs for English desktop and Chinese phone. At 14° E, 40° N the sampled sea alpha stayed zero. Importing a changed owner at Rome changed the sampled tint and the stroke count from 192 to 204. Advance a month and check for errors.
- Run node tools/hosted-political-smoke.mjs after deployment to check the live map layers and mode switching.

## City labels and political edges

At regional and closer scales the atlas checks the visible standards, Rubicon caption, command panel, legend and other controls before placing a settlement name. It can move the name west, put it below the anchor on a short leader, or retain a compact dot. Cities next to their own army at close scale keep the existing dedicated offset. The layout uses rendered objects only. No unit intelligence or geographical coordinates change.

The old political tint combined two blurred coats at 21% and 22% opacity. A single 38.4% coat with 0.55 pixel smoothing now limits the fringe at control edges. The 2048 × 1024 land mask and control polygons are unchanged. The coarse extent of playable territory is still apparent north of Italy. This is a visual change, not an ancient shoreline reconstruction.

- `node tools/coast-review.mjs` checks Brundisium against the desktop orders panel and Ariminum against the standard on desktop and mobile. Set SPQR_ZH=1 for Chinese and SPQR_PREVIEW_URL for a deployment. Both pins must remain named and hit-testable.
- `node tools/site-standard-review.mjs` selects Ariminum and the Italian levies separately on Senate Standard in three modes and two languages.
- `node tools/political-land-wash-browser-smoke.mjs` samples Rome before and after changing ownership, imports a save, verifies the open-water sample at 14° E, 40° N has zero tint and checks that terrain retains the frontier lines. This is a spot check, not an exhaustive audit of every coast.

## Aquileia and the Alpine foothills

Aquileia's marker fell beyond the original source outline. Its former supplementary area had a conspicuous 24-sided arc. Only that supplementary area now uses the bundled zoom 9 Mapzen Terrarium elevation tiles. The existing game radius is an upper bound. From the city, 144 bearings sample relief at 0.005 degree steps in the builder's scaled coordinates. Each step uses nine height samples. The distance cost increases by one per 100 m above 120 m. A three-bearing weighted average limits isolated noise. These numbers are cartographic choices, not historical jurisdiction or movement costs.

The result is intersected with the original patch and clipped against the same land mask and neighboring settlements. The northernmost latitude changes from 46.448° to 46.284°. The city, routes, army rules and historical source geometry stay fixed. The new edge trims the eastern uplands while retaining the western plain. This does not reconstruct the ancient lagoon.

Rebuild with `node tools/build-grand-polygons.mjs` using SPQR_GRAND_POLYGON_OUTPUT for a comparison file. The old and new builders differed only at t003. A baseline regeneration also showed tiny coordinate rounding differences from the published Egyptian cells egypt and t112, so this release retained the shipped coordinates of all 120 other cells.

Checks include `node --test test/aquileia-relief.test.js`, the polygon geometry and overlap audits and `SPQR_AUDIT_ALL_CELLS=1` with `node tools/audit-catchment-coast.mjs`. All 121 anchors were inside their cells. No pair met the overlap reporting threshold of 1e-8 square degrees. No cell had offshore area at the audit's whole-square-kilometre precision. For a matched browser view use SPQR_AQUILEIA=1 with `node tools/coast-review.mjs`.
