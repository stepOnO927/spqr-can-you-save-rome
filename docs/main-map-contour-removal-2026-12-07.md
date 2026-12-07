# Main campaign map: overview contour removal

7 December 2026. The playable campaign SVG used a full-basin modern elevation image and three extra 800, 1,600 and 2,400 m contour paths. In the western political overview, those paths drew fine, irregular loops over the Alps, Iberia, Anatolia and North Africa. The linework made the relief look creased without giving an actionable military distinction.

## Comparison

I captured matched 1440 × 900 Chrome frames for the western Political and Terrain overviews and the eastern Terrain overview. Both variants used the same campaign, camera, map assets and loaded images. The comparison waited for network idle and a further settled interval; an earlier capture was discarded because the relief image had not loaded. The trial changed only visibility of `.grand-terrain-contour`.

The contour-free frames retained mountain shading, coast, sea depth, rivers, faction fills, frontiers, labels and standards. The Alps and North African uplands read as broad terrain instead of dense loops in both modes. The eastern overview showed the same benefit. The game now omits these generated overview paths. The contour asset remains in the repository for traceability; this change does not alter the detailed atlas or its optional local contour layer.

Three other same-camera close-atlas trials were rejected. Smoothing DEM tile elevations and inserting a two-scale directional color tile blurred valleys and slopes. A flat 0–300 m lowland palette made the foothill transition blotchy, with or without major contour lines. None of those candidate tiles or palette changes entered the shipped map.

## Verification and limits

The six matched overview screenshots and rejected terrain candidates are in the local `outputs/` review area. `test/grand-frontier.test.js` checks that both overview modes retain relief and faction frontiers without the removed lines; all 890 Node rules pass. The full grand browser route checks a playable Senate campaign, atlas transfer, map modes and bilingual UI.

This is a readability correction to the campaign overview. The close atlas still uses modern elevation and has soft landform detail. Ancient shoreline reconstruction, regional geography review, lower-end physical-device performance and player art acceptance remain open.
