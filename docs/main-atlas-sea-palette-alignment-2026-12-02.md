# Main-map and atlas sea palette alignment — 2 December 2026

## Observation

The main campaign SVG and detailed atlas use the same coastline source and faction identity colors. Their seas diverged visibly: the main map graded from `#326b78` to `#103f53`, while the atlas uses `#2b626d`. In side-by-side 1440 × 900 screenshots, the main Mediterranean looked substantially darker and bluer than the atlas.

## Change

The main sea now grades `#34717a` → `#2b626d` → `#24545f`. The atlas's `#2b626d` is the middle stop. The gradient retains slight depth and separates sea from parchment land. No ownership colors, coastline geometry, political boundaries, unit markers or save data changed. The main map import version was advanced so an existing browser loads the new asset.

## Verification

- Inspected before/after main-map captures and the current atlas at the same sea basin. The water tones are closer, with the coast still readable in political and terrain modes.
- `node tools/main-map-sea-label-smoke.mjs` passed. In English and Chinese at 1440 px, Mediterranean and Black Sea labels remained on water in both modes and there were no page errors. At 390 px, the mobile Italian close map remained visible in both languages; its overview sea names are intentionally absent at that zoom.
- This is a restrained color correction. Whole-basin relief, cartographic labels, historical pass coverage and long-session atlas performance remain open in `OPEN_WORK.md`.
