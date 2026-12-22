# Mediterranean relief

The regional atlas uses modern Mapzen Terrarium heights bundled in map-lab/terrain. The data describes modern topography. Pale peaks indicate height, without claiming a snow line for 49 BCE. Sea and lake masks still define the shore. The political simulation reads its existing control cells.

Run `node tools/build-basin-relief.mjs` with Playwright and Chrome. It samples one 8100 × 4096 Mercator grid before splitting it into ten panels. Bilinear sampling crosses tile edges. Slope lighting combines three distances with a latitude correction and a soft limit to reduce glare. The build read 631 tiles at zoom 7 and 15 fallback tiles at zoom 6. The ten WebP files together weigh 1,449,582 bytes versus 4,932,228 for the previous relief alone. This measures file size only.

The regional key and the generator use map-lab/relief-key.js. Regenerate the panels and update their URL version when changing the ramp. Close views use local elevation colors, with a separate lowland key in Egypt. The optional relief control governs extra dynamic shading.

Run `node --test test/basin-relief.test.js test/physical-map.test.js` and `node tools/atlas-terrain-legend-smoke.mjs`. Set SPQR_MOUNTAINS=1 and run `node tools/coast-review.mjs` for the Alps, Salona, Apennines, Dolomites and Nile Delta at 1366 and 390 pixels. Set SPQR_ZH=1 for Chinese. These views sample the atlas and do not verify every coastline or political boundary.
