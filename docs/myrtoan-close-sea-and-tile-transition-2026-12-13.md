# Myrtoan close-sea caption and tile-transition review — 13 December 2026

## Cartography

The close Aegean camera left the water west of the Cyclades without a local name. The atlas now places **Myrtoan Sea / 米尔托翁海** at 23.9° E, 37.35° N between zoom 7.9 and 9.5. The caption is an orientation marker, not a claim that an ancient sea had a surveyed boundary. Strabo distinguishes the Myrtoan waters in his Mediterranean account ([*Geography* 2.5](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Strabo/2E2%2A.html)); the atlas retains modern GSHHG shoreline and qualitative modern bathymetry. No 100 CE Ravenna reconstruction or undated Po-coast overlay is presented as a precise 49 BCE coast.

## Render defect and fix

An island-to-sea scripted camera jump briefly exposed a vertical rectangular color boundary through open water. Layer isolation tied it to an overzoomed `sea-depth-close` raster tile from the preceding camera. At the same camera, waiting for the tiles to settle removed the boundary. Changing the depth layer's opacity during movement created a less consistent flash and was rejected.

The existing charting curtain now covers scripted moves of at least one degree or 0.7 zoom levels. Nearby jumps wait at least 650 ms, with the existing source-quiet and tile-ready checks; larger moves retain their 2,000 ms minimum. Manual pan/zoom remains immediate. The actual depth colors and source files are unchanged.

The Aegean smoke route now waits for the new camera's completed chart, verifies the bilingual caption is over sea and clear of panels, and samples both sides of the former desktop tile boundary. Its initial asynchronous wait could sample an old camera state, so the route now waits in the page until movement, tiles and the chart curtain have all settled. Both 1440 × 900 English and 390 × 844 Chinese screenshots were inspected: `outputs/aegean-label-smoke/myrtoan-en-1440.png` and `myrtoan-zh-390.png`.

## Verification and limits

- All 49 physical-label anchors classify on the correct land/sea/water type.
- Six desktop and two phone close-sea cameras had no page errors or missing assets.
- The 121-settlement offline atlas and three focused physical-map rules passed.
- The full project test suite passed **903/903**, and the grand browser campaign route passed.

The smoke route measures a software-rendered Chrome session. Direct drag/zoom on physical devices and broader art acceptance remain open. The close-sea bathymetry is modern and schematic, not a Republican-era sounding chart.
