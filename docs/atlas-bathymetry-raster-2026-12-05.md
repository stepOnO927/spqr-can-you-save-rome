# Detailed atlas sea-color pass — 5 December 2026

The detailed atlas formerly painted a single teal sea color at every scale. A raw Natural Earth bathymetry fill trial made hard-edged, cliff-like patches, so it was rejected. The shipped renderer instead blends the existing bundled 200 m, 1,000 m, 2,000 m and 3,000 m Natural Earth depth polygons into the eight existing overview sea images. It softens the color boundaries before clipping with the bundled GSHHG land shape. The exact vector ocean becomes fully opaque by zoom 7.5. Land images, faction ownership and naval intelligence are unchanged.

The generator is `tools/build-overview-coast.mjs`. Its eight sea PNGs grew from 1,209,478 to 4,254,786 bytes in total; the number and dimensions of GPU image sources did not increase. The colors are modern qualitative geography, not ancient soundings or navigational reports. English and Simplified Chinese terrain and map-mode notes distinguish color from decorative wave marks and dated naval intelligence. Source and license: [Natural Earth bathymetry](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-bathymetry/) and [public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/); GSHHG coastline provenance is in `map-lab/SOURCES.md`.

Verification:

- A full pixel-by-pixel alpha comparison against the previous eight PNGs found **zero mask differences**. This checks that the new color does not paint previously transparent land or remove water.
- `tools/overview-coast-smoke.mjs` passed in both languages through zooms 5.78, 5.92, 6.48, 6.52, 6.89 and 6.91. It also checked regional labels and clickable map cells.
- `tools/atlas-sea-review.mjs` captured basin, Mediterranean, Italy and Adriatic terrain views without page or asset errors. The same route at 390 × 844 captured phone views without page or asset errors.
- `npm test` passed **817/817** rules.

This improves regional sea/land reading; it does not complete the entire requested cartographic redesign. In particular, sharpness of close land relief, historical geography outside audited areas and performance on lower-end physical devices remain open. The main campaign map still has its separate sea gradient.
