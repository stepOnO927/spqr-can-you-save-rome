# Main campaign full-frame map audit — 6 December 2026

## Why the frame changed

The detailed atlas already extended to 70°E, but the playable campaign SVG and both of its raster relief layers ended at 50°E. A scan of all 121 operational polygons also found southern tails below the old 24°N edge: `t111` reaches about 23.36°N and `t120` about 22.91°N. An eastern camera alone would still cut those cells. The SVG, background, rasters, graticule and drag limits now use −12° to 70°E and 55° to 22°N. The original projection formula remains unchanged, so western places, borders and units retain their former map coordinates and scale. New map dimensions are approximately 1,587.1 × 691.9 SVG units. The western opening still uses its former 1,200 × 650 view.

## Sources and reproducibility

- Political mode's 6,348 × 2,768 relief and 800/1,600/2,400 m generalized contours were regenerated from bundled Mapzen/AWS Terrarium elevation with `SPQR_RELIEF_SCALE=2`, `SPQR_RELIEF_FORMAT=webp`, `SPQR_RELIEF_OUTPUT=assets/mediterranean-relief-main.webp` and `SPQR_MAIN_CONTOUR_OUTPUT=assets/mediterranean-contours-main.js` in `node tools/build-main-relief.mjs`. The WebP is 662,094 bytes, SHA-256 `B2378859EBE97D3A7F2C8B6944ED64EE49C1C167C2BC98CBBACA4890E7A61B9A`.
- Terrain mode's full-frame Natural Earth II relief was cropped by `tools/crop-natural-earth-main.ps1` from `NE2_LR_LC_SR.tif`, using source rectangle `(7560,1575,3690,1485)`, then encoded with `node tools/encode-natural-earth-main.mjs`. The source is the [Natural Earth II version 2.0.0 public-domain medium raster](https://www.naturalearthdata.com/downloads/10m-raster-data/10m-natural-earth-2/); its ZIP SHA-256 is `F062EAD21AAAD36ECF2D7F8D21F3F9D249F491FD587BCF4D509F4EE6573F93B3`. The shipped 6,348 × 2,768 WebP is 980,170 bytes, SHA-256 `49CC041848CC54FEF81F944046013577463E76C3A8A427F2F3506563B9032A67`. The source TIFF and trial PNG stay outside version control.
- Land and sea continue to use the separately sourced GSHHG mask and Natural Earth Caspian polygon. Faction ownership and the 121 game cells were not redrawn. These are present-day reference terrain and operational partitions, not a reconstructed 49 BCE coast, vegetation or political border.

## Observed checks

`node tools/main-map-east-smoke.mjs` started a Caesarian grand campaign, moved east with the visible control, checked the full background and both relief dimensions, selected Susa by clicking an actual eastern cell, switched Political/Terrain modes, navigated east on a phone-width screen and opened a Parthian campaign near its home territory. It observed no missing local assets or page errors. The Susa polygon's eastern tail reached SVG x≈1,538.8 and its southern tail y≈672.8, both inside the new frame. A point at 55°E, 27°N selected that cell. The main-map sea-label smoke passed English and Chinese desktop and mobile layouts without coastline crossings or page errors. `npm test` passed 884 of 884 rules. Screenshots in the ignored `outputs/` directory were inspected for the Caspian, Black Sea, Persian Gulf, eastern land relief and old 50°E transition.

The separate grand browser smoke remains the broader campaign control check. These checks show the tested routes and viewports, not every possible pan, zoom, device or historical reconstruction. Broader artistic acceptance and historical-geography review remain open.
