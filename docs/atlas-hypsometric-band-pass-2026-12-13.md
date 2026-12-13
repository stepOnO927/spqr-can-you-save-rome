# Modern elevation band pass · 13 December 2026

The high-zoom atlas used a continuous green/brown DEM color ramp. At Ariminum and in the Apennines it blended most slopes into a soft, mottled texture. The terrain source itself was already high resolution; an additional hillshade strength trial did not remove that softness.

## Same-camera decision

`node tools/atlas-contour-trial.mjs` captures four unchanged cameras with the legacy ramp, a muted continuous ramp, a five-class modern elevation ramp, and each ramp with the existing Italy contour lines. The output is ignored under `outputs/atlas-contour-trial/`. At Ariminum (z8.8), central Apennines (z8.5), Rome (z7.1) and the Alps (z7.1), the five-class ramp made lowland and mountain forms easier to separate. The existing contour line geometry looked angular and crowded at close zoom, so it remains a player-controlled option. The banded colors use narrow transitions rather than false precise boundaries.

The shipped atlas now uses pale stone lowlands, muted ochre foothills, sage/gray middle and high ground, and pale high summits for the regional and local DEM color layers. Egypt retains its own low-elevation desert and Nile Delta ramp. The legend now uses the same class colors in English and Chinese. No DEM, coast, historic border, territory, city coordinate, or gameplay rule changed. These are **modern elevation classes**, not a reconstruction of vegetation or of the 49 BCE landscape.

## Verification and limits

`node tools/atlas-active-relief-trial.mjs` captured the actual REL-off/on/60%-strength paths after the new palette. Relief remained switchable and the banded landforms remained legible with it on. `node tools/atlas-art-direction-trial.mjs` captured settled Alps, Rome, Ariminum and Aegean cameras with no page or asset errors. `node tools/atlas-other-regions-trial.mjs` checked native-DEM coverage, edge transitions, and loaded tiles in Iberia, the Aegean, Gaul and Egypt, then checked a 390-pixel Chinese map without horizontal overflow or page errors. `node tools/atlas-terrain-legend-smoke.mjs` passed desktop and 390-pixel English/Chinese text, swatch size and overflow checks. The full rules run is recorded in `NEXT_STEPS.md`.

The approach is a clearer cartographic rendering of bundled modern geography. It does not settle the user's judgment of the whole map, physical-device performance, ancient shoreline and river reconstruction, or remaining historical site review. The plateau around central Iberia and lowland Gaul have little relief to show at these scales; adding invented texture would be misleading.
