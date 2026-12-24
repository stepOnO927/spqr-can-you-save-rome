# Classic grand campaign map

The three map controls share the current camera. The military view keeps colored faction flags, paired borders and city dots, and reduces the ordinary control wash to 9 percent. Friendly troop counts appear on ivory counters. Other armies appear only at the locations supplied by the campaign sighting records, with a question mark and a dated SVG title. The presence of a marker does not confirm that a force is still there. The army panel continues to handle orders. The political and terrain views show exact numbers below a thousand so a surviving detachment cannot round down to zero.

The sea under the land SVG uses the bundled Mapzen Terrain Tiles on AWS (Terrarium elevation, modern NOAA ETOPO1 seabed reference). The detailed atlas and classic map use the same samples. The classic renderer projects latitude linearly across 55° N to 22° N, with longitude from 12° W to 70° E. The builder resamples each output row from the corresponding Mercator interval. The 6348 × 2768 image is visual context only. Modern depths do not determine ancient routes, intelligence or navigability. The inland Caspian polygon remains separate.

## Verification

- Run `node tools/build-main-sea.mjs` to rebuild the raster. This pass read 631 tiles at zoom seven and 15 at zoom six. The encoded file is 134,058 bytes.
- Run `node --test test/classic-military-map.test.js` for the Senate in both languages, a hidden change of position and size, save reload, removal of an old report and a 317-person detachment.
- Run `node tools/main-map-east-smoke.mjs` for the east and south extents, contrasts between shallow and deep samples, selection at Susa, responsive legends and a Parthian start.
- Run `node tools/main-map-coastline-palette-smoke.mjs` for all three modes, 121 territories, a localized controller key, 1440 and 320 pixel English views and a 390 pixel Chinese view. The local check uses fallback fonts. These are browser viewports, not physical device tests.

[Desktop military view](classic-military-en.png) · [Mobile military view](classic-military-zh.png)
