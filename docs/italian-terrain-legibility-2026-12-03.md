# Italian terrain legibility review — 3 December 2026

The Italian zoom-8/9 map was reviewed at the same Ariminum and central-Italy camera positions. Dense modern contour paths created a crumpled-paper pattern near Ariminum. Hiding them clarified rivers, the coast and the Apennine ridge, but the older zoom-8 terrain coloring alone looked soft. The existing higher-resolution DEM now starts at zoom 8, with subdued color strength at the transition; the old zoom-9 strength remains. The sea and land remain distinct, and cities and historic overlays stay visible.

Italian contour lines start off in a new bilingual Settings control. Players who need modern elevation lines can turn them back on, and the choice persists in browser storage. The terrain legend describes these lines only when they are displayed. This display preference does not change campaign saves or combat.

The same-camera local screenshots are under the ignored `outputs/atlas-contour-legibility-trial/` and `outputs/atlas-relief-opacity-review/` directories. The review compared default, no-contour, stronger and softer relief, and hillshade-enabled views. The first quick comparison script timed out when it forced a DEM layer to reload during a screenshot; the subsequent fixed-camera color comparison completed without page errors.

Verification: the full offline atlas operation route passed all 121 settlement anchors at both desktop and 390-pixel mobile widths, including native zoom-8/9 terrain and the new bilingual contour switch. The separate mobile touch route passed map modes, menu, save and load. The sea-engraving review reported no page or asset errors, and all 809 rule tests passed. These checks do not measure loading speed on a range of physical devices.

This is a close-Italy readability improvement, not a finished whole-basin art pass or a reconstruction of ancient topography. The high-resolution source may take longer to load at zoom 8; the browser atlas test checks that it completes. Regional coast and historical-map accuracy remain separate open work.
