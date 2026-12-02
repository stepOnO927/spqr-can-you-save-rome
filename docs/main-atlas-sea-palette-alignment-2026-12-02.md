# Main-map and atlas sea palette alignment — 2 December 2026

## Observation

The main campaign SVG and detailed atlas use the same coastline source and faction identity colors. Their seas diverged visibly: the main map graded from `#326b78` to `#103f53`, while the atlas uses `#2b626d`. In side-by-side 1440 × 900 screenshots, the main Mediterranean looked substantially darker and bluer than the atlas.

## Change

The main sea now grades `#34717a` → `#2b626d` → `#24545f`. The atlas's `#2b626d` is the middle stop. The gradient retains slight depth and separates sea from parchment land. No ownership colors, coastline geometry, political boundaries, unit markers or save data changed. The main map import version was advanced so an existing browser loads the new asset.

## Verification

- Inspected before/after main-map captures and the current atlas at the same sea basin. The water tones are closer, with the coast still readable in political and terrain modes.
- `node tools/main-map-sea-label-smoke.mjs` passed. In English and Chinese at 1440 px, Mediterranean and Black Sea labels remained on water in both modes and there were no page errors. At 390 px, the mobile Italian close map remained visible in both languages; its overview sea names are intentionally absent at that zoom.
- This is a restrained color correction. Whole-basin relief, cartographic labels, historical pass coverage and long-session atlas performance remain open in `OPEN_WORK.md`.

## Mobile follow-up

The 390 px screenshot exposed a separate header contrast bug: the language button inherited a dark hover background from the old header while the new parchment header uses dark text. Hovering made its label hard to read. The new hover state uses a lighter parchment fill with the same dark text; the browser smoke checks both computed colors and the screenshot in English and Chinese. The resize check now waits for the close map to render before asserting that overview sea names are absent.

## Public preview

The Git-connected production preview automatically built the updated independent branch as deployment `dpl_77B6rzv5mkHPvNi6tdvzsfMGr47R` from commit `22f93b6fe1c1299b4b386b03ff9b61bea5e2d321` and attached `spqr-independent-preview.vercel.app`. A separate manual API deployment request had returned Vercel's daily free-deployment limit; the automatic Git build succeeded. The same browser smoke then passed against the public alias: it read the three new sea-gradient stops from the actual page, checked both language labels in political and terrain modes at 1440 px, checked the readable hovered language button and close map at 390 px, and observed no page or missing-resource errors. The subsequently added hosted-run option and this note do not change player-facing assets.
