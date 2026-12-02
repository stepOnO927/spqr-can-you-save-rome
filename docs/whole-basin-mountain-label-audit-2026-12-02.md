# Whole-basin terrain orientation — 2 December 2026

## Why this pass

At a 1440 × 900 whole-Mediterranean view, the matched shoreline and water palette made land and sea distinct, but the pale continental relief had very little geographic structure to read. The map named the Iberian Peninsula and Sahara while omitting the major ranges that explain the terrain around them.

## Cartographic change

The detailed atlas now labels the Pyrenees, Atlas Mountains, Balkan Mountains and Taurus Mountains in English and Simplified Chinese at overview zoom 4.1–5.25. The existing Alps label starts at 4.1 instead of 4.3. These are modern physical-geography orientation labels, not claims about 49 BCE borders or mountain-route availability. Their muted brown italic style differs from sea names, city plaques and faction standards. The labels disappear at closer zoom where local settlements and routes need space; mobile view clips labels outside the viewport.

The source positions were checked against the shipped GSHHG land mask. No historical territories, terrain heights, sea mask, routing, simulation or saved game data changed.

## Verification

- Matched 1440 × 900 English and Chinese whole-basin views at 16°E, 37°N, zoom 4.2 showed all five range names. The browser check verified each was visible without colliding with another physical label, major city or faction standard.
- English and Chinese 390-pixel basin views, plus the default Italian regional view at zoom 5.45, rendered without page errors. The Italian view still shows the Alps and Apennines while retaining city and sea labels.
- `node tools/offline-atlas-smoke.mjs` passed: MapLibre loaded the atlas, 121 settlements, regional terrain through zoom 7 and native 8–9 relief at every settlement anchor.

This is an orientation and typography pass. Whole-basin terrain art, uncertain ancient geography, lower-end device review and user visual acceptance remain open.
