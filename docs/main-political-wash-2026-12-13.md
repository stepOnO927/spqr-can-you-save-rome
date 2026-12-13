# Main campaign political wash

The opening map's 121 playable political cells had a nominal `.38` ownership fill over the relief image. In the 1440 × 900 basin view, the approximate cell geometry made several ownership areas read as opaque round stains, particularly near Cisalpine Gaul and eastern Anatolia. Terrain detail was obscured even though the coastline and internal border geometry were correct.

The ordinary Political-mode cell fill is now `.20`. The selected cell remains `.62`, and the Terrain-mode fill and faction-colored frontiers are unchanged. This is a visual hierarchy adjustment: political control stays visible as a muted color wash and as frontiers, while the land relief remains legible. It changes no territory ownership, military visibility or click targets.

The screenshots use the same starting game, viewport and camera, after all map assets settled:

| Before: `.38` | After: `.20` |
| --- | --- |
| ![Political map before](images/main-sea-name-clearance-2026-12-13.png) | ![Political map after](images/main-political-wash-2026-12-13.png) |

The English/Chinese desktop Political and Terrain views and 390-pixel map route were rendered again. The eastern-map browser route initially failed on its obsolete fixed `1200 × 650` opening view assertion: the current full-viewport layout opens at an aspect-matched `1130 × 692`. The check now verifies that the opening view fills its aspect and that the East control reaches the actual far map edge. It passed, including Susa selection, terrain imagery, Chinese controls and phone panning. The full grand campaign browser route and all project rules were also run as regression gates. This improves the wash, but the operational cell boundaries are still approximate gameplay partitions, not a reconstruction of 49 BCE administrative borders. Whole-map art direction, historical geography and physical-device performance remain open.
