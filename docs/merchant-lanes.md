# Merchant lanes across the Mediterranean

The original sampling check passed even though nine of twelve routes crossed the bundled coastline. Fourteen legs intersected land in longitude and latitude. A fifteenth, on the Pontic timber route, intersected an island only after projection to Web Mercator.

The revised tracks add intermediate waypoints without changing terminals, route IDs, intelligence, cargo, or sailing costs. MapLibre keeps the bends when tiling the trade layer. These are illustrative corridors checked against modern land geometry, not reconstructed ancient itineraries. At regional scale a two-pixel stroke can still overlap a coast.

- Run `node tools/audit-trade-corridors.mjs` for land samples along the paths.
- Run `node --test test/merchant-crossings.test.mjs` for intersections against individual shoreline edges in both coordinate systems. Former crossings off Malta and in the Aegean serve as controls.
- Set `SPQR_MERCHANTS=1` and run `node tools/coast-review.mjs` for the Senate opening at 1366 and 390 pixels. The review compares the live route source with the checked geometry and captures Malta, Tuscany and the Aegean.
