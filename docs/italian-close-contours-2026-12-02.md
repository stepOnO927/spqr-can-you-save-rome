# Italian close-map contours — 2 December 2026

At the Ariminum, Florence and Rome close cameras, the previous 500/1000/1500 m contours were derived from every fourth pixel of the bundled z9 Mapzen Terrarium tiles and simplified to roughly 0.004 degrees. Enlarging their stroke in an earlier trial exposed angular bends. This pass retraces the **same modern DEM**, sampling every second pixel, simplifying to 0.001 degrees, and drawing 250/500/750/1000/1250/1500 m lines. The generated module packs coordinate deltas and restores the exact rounded positions when loaded: all 91,967 points across 995 lines matched the uncompressed trial. It does not claim ancient terrain or change coast, battle geography, ownership, movement or saves.

The stable-camera 1440 × 900 images under `outputs/contour-fine-trial/` show more continuous foothill and ridge forms at all three locations; rivers, lake and shore edges remain readable. A 390 × 844 route at the same three locations had no page errors, though the narrow screen necessarily shows less terrain. The bilingual terrain legend now states the actual 250–1500 m contour span. A static pan test and the atlas browser smoke route passed, including 121 settlements, zoom transitions, map symbols and bilingual legend checks. Regeneration is byte-for-byte reproducible with `node tools/build-italy-contours.mjs`.

| Source | Raw JS | Gzip level 9 |
| --- | ---: | ---: |
| Previous Italy contour geometry | 204,262 bytes | 57,681 bytes |
| New Italy contour geometry, packed | 357,496 bytes | 226,311 bytes |

The software-rendered same-camera drag samples produced 7.72/7.42/7.53/7.16 callbacks per second with the former geometry (contours off/on/on/off), and 7.28/6.65/7.34/7.27 with the new geometry. This is one noisy callback diagnostic, not displayed frames or mobile hardware performance. Packing reduces the new transfer estimate from 469 KB to 226 KB gzipped, but the larger file and client decoding are still loading costs. A future whole-basin art pass should use regional tiled geometry instead of copying this approach across every country.

This is a local improvement in reading Italian mountain shapes. The underlying DEM color wash is still soft, and whole-basin cartographic art, historically uncertain ancient geography and low-end device acceptance remain open. A separate polygon-color trial was rejected because synthetic catchment edges looked like surveyed borders around Greece and Egypt; a dense site-dot trial also made the basin look like a modern dashboard. Neither went into production.
