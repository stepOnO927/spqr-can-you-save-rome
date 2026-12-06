# Coast-clipped close sea-depth pass

Date: 5 December 2026. Independent SPQR branch only.

The detailed atlas previously replaced its basin and regional bathymetric colors with flat water by zoom 7.5. A first direct `color-relief` trial reused the bundled Mapzen Terrarium elevations but visibly tinted low coastal land and placed dark shadows around islands. It was rejected. The accepted pass pre-renders the same negative-height values into WebP tiles and removes every land pixel using the playable GSHHG land polygons. The vector ocean mask and coast line still determine land/sea; neither political control nor navigation rules change.

`tools/build-close-sea-depth.mjs` reproduces 600 zoom-7 tiles without network access. They total 837,232 bytes; 30 outer-edge tiles have no bundled DEM and are transparent, leaving the existing base sea. Color is deliberately restrained and fades in between zoom 7.5 and 8.0. It is a modern geographic reference, **not** a measured ancient sounding or a claim about sea level in 49 BCE. Mapzen's stored provider manifest records NOAA ETOPO1 among the source datasets.

Same-camera comparisons at the Adriatic, Ariminum and Aegean showed more legible underwater basins and shelves without the earlier coastal land tint. The desktop/phone browser route covered six desktop cameras and two 390-pixel cameras, switched English/Chinese and Terrain/Political modes, checked the source note and legend, and recorded zero page errors, missing sea-depth assets or horizontal overflow. The captures are in ignored `outputs/atlas-close-sea-smoke/`. The complete Node and grand campaign browser results are recorded in this change's validation.

Remaining visual work includes sharper local land relief, wider historical-geography review, a real low-end-device performance measurement, and player visual acceptance. The generated seabed is constrained by the resolution of the underlying modern DEM and must not be presented as precision navigation data.
