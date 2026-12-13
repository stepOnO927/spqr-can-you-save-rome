# Close sea: false diagonal and empty chart surface

13 December 2026. On a settled 1440 × 900 Terrain capture centered on Italy at zoom 7.1, a thin dark diagonal crossed the open Adriatic. It looked like a misplaced coastline or color seam. At zoom 8.25, the Adriatic occupied most of the screen with very little visual structure.

## Layer diagnosis

The diagonal survived when the modern close-depth raster and then all overview sea images were hidden. It disappeared only when the final vector ocean fill was hidden; hiding the close sea-paper pattern did not remove it. The final ocean fill was drawing an antialiased edge of its source polygons over water. That edge is not a real shore. The separate sourced coastline layer already draws the true shore, so `sea-final` now disables fill antialiasing. The ocean mask, modern depth data, island outlines, geographic positions and gameplay sea routes are unchanged.

The close sea-paper tile now adds nine sparse paired wave marks to its existing fine grain. The marks are clipped to the same ocean geometry, are deliberately decorative and encode no depth, current, route or enemy location. The existing English and Chinese atlas notes already label the waves as decoration.

## Same-camera comparison

The before frames use the preceding committed map modules; the after frames use the revised local modules. Camera, viewport, map mode and terrain sources are identical.

![Italy before: a false diagonal across open water](images/sea-seam-before-italy.png)
![Italy after: the diagonal removed and coastline retained](images/sea-seam-after-italy.png)
![Adriatic before: close water reads mostly as a flat field](images/close-sea-paper-before-adriatic.png)
![Adriatic after: sparse chart-style waves on water](images/close-sea-paper-after-adriatic.png)

`node tools/atlas-sea-review.mjs` rendered the whole basin, Mediterranean, Italy and Adriatic without page errors or missing local files. `node tools/atlas-close-sea-smoke.mjs` passed six desktop and two 390-pixel phone cameras across English and Chinese, including Terrain and Political views. The full offline atlas loaded all 121 settlement anchors and native zoom 8–9 relief. All 902 project rules passed. This repairs one visible sea artifact and one sparse close-water treatment; it is not acceptance of the entire map art direction, ancient geography, or low-end device performance.
