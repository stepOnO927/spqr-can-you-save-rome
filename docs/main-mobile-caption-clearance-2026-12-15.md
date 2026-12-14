# Main campaign map: phone caption clearance — 15 December 2026

## Finding

The 390 px Chinese Terrain view did not have actual caption-to-caption collisions, but the city names were crowded. At 320 px, a few names touched or disappeared beneath the fixed source credit and turn controls. The map had no post-render check for those overlays.

## Change

- Increased the city-name clearance in mobile map coordinates from 5 to 8. The narrower-than-390 px overview uses 14 so the longer English names do not collide; close views keep 8 to preserve enough named places.
- After each map render, compare rendered city captions with the source credit, map controls and turn bar. Hide only a caption that is materially obscured. Its place marker and accessible selection target remain.
- Re-render after an open-sea drag so the newly visible city names and their clearance update when the camera moves.
- Kept the existing region-title collision pass after this check so hidden city captions do not unnecessarily displace regional titles.

The [previous 390 px Chinese view](images/main-mobile-caption-before-2026-12-15.png) and [current view at the same camera](images/main-mobile-caption-after-2026-12-15.png) show the spacing and source-credit change.

## Verification

`node tools/main-mobile-place-spacing-smoke.mjs` passed 60 real campaign combinations: 320, 340, 341, 360 and 390 px; English and Chinese; Terrain and Political; overview and two closer zooms. Each view retained at least five visible names, with no material city-to-city, city-to-army or city-to-control overlap, no horizontal page overflow and no page or local-asset errors. Roma and Ravenna remained named at the 390 px middle zoom. The normal desktop `grand-label-review` reported no English/Chinese caption collision or caption over water, and the six `grand-frontier` rules passed.

The 320 px drag check selects a real open-sea point, moves the camera and rechecks city names against the fixed controls and army flags.

This is phone legibility maintenance. It does not complete the larger map-art, historical geography or physical-device performance work.
