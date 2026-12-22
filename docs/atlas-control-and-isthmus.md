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

## Relative relief across 14 cells

The 12 cells built entirely from settlement catchments now use the bundled zoom 9 Terrarium tiles. The algorithm compares heights with the settlement's neighborhood, accounting for local changes along each bearing. This permits highland towns to retain control along their own plateau. The model combines 45% of this distance with 55% of the old maximum radius. Previously adjoining cells constrain the result at shared edges. Only the polygon containing the city is trimmed. Detached islands keep their coordinates. A trial using undiluted terrain reach left only 39% of Salona's projected cell area and removed offshore parts, so it was discarded.

The two larger supplementary patches at Metellinum and Damascus use terrain only inside their prior patch envelopes. The builder reduces the adjustment if it would disconnect a patch from the source geometry. Damascus used half strength and Metellinum full strength. These are illustrative limits on control. They do not establish ancient borders or alter routes, movement costs or tax yields. Flat sectors can still follow the old envelope.

Run `node tools/check-relief-cells.mjs` with revision 86eed316 available. It compares the other 107 cells exactly, regenerates the 12 standalone cells, checks component counts and detached parts and compares 205 pairs sharing edges. The full polygon builder separately generated both supplementary patches. The same two Egyptian rounding differences noted above were excluded. Geometry, overlap and full land-mask checks found 121 anchors inside their cells, no malformed rings or overlap above threshold, and no offshore area at whole-square-kilometre reporting precision.

For the browser route, set SPQR_RELIEF_SITES to `illyricum,t116,t069,t070,t072,t073,t074,t075,galatia,t094,t095,bosporus,t097,t104` and run `node tools/coast-review.mjs`. This drives both desktop and mobile widths through each map target, selects its marker and checks the actual selection title.

## Settlement lettering

At regional and local scales, named sites use outlined ink with a faction-colored diamond. Major names have larger lettering. The diamond remains at the settlement when a label faces west or moves south. Compact dots are centered on the projected coordinate. The original left anchor had placed their centers 5–7 pixels east. Hover and keyboard focus reveal the name, with the pointer still over the expanded label. The dedicated physical atlas and intentionally offset labels beside a close-up army retain their own styling.

On screens up to 480 CSS pixels wide, the land standard has a shorter pole and field. Its troop count keeps the same size. In the 390-pixel central Italy view, this clears the save toolbar without pushing XIII over Bononia. The disputed Rubicon label retains its approximation mark. Place coordinates, campaign control and terrain data are unchanged.

Set SPQR_ANCHORS to 1 and run `node tools/coast-review.mjs` with Chrome and Playwright. Repeat with SPQR_ZH set to 1. The default route checks the political opening, central Italy in terrain mode, Campania in military mode and the delta in political mode at 1366 × 768 and 390 × 844. It compares marker centers with projected site positions within 1.1 CSS pixels per axis, excluding deliberately displaced army-adjacent names. It checks the XIII standard against the mobile save toolbar at zoom 6.2 and selects a compact dot after expanding it under the pointer. These views sample the map. They cannot rule out collisions in every camera position or custom save.
