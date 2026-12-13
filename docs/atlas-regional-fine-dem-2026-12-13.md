# Earlier fine terrain in the regional atlas · 13 December 2026

The detailed atlas still blurred the Alps and central Apennines at camera zoom 6.5–6.6. Its zoom-6 color wash appeared before the already bundled, sharper zoom-7 DEM, which previously did not appear until zoom 7. This was a rendering threshold, not a shortage of geographic data.

`node tools/atlas-fine-regional-trial.mjs` compares the former layer settings with the new ones on one MapLibre page at identical Alpine, central-Italy and Aegean cameras. The generated captures are in ignored `outputs/atlas-fine-regional-trial/`. The trial waits for tiles, the charting curtain and map opacity before each capture. At Alpine zoom 6.5 and Italian zoom 6.6, the existing zoom-7 elevation classes show narrower ridges and valleys than the old zoom-6 wash. The Aegean coast and sea mask remain separate. A stronger flat 70% overlay was tested but not selected; it added contrast without more information.

The shipped style begins the existing zoom-7 color relief at camera zoom 6.2, fading from zero to 45% at 6.5, 55% at 7, and the prior 72–82% at 7.3–7.5. The coarse zoom-6 color wash is disabled; that DEM still drives intermediate optional hillshade. No tile, shoreline, sea-depth image, historical border, city coordinate or game rule changed. The terrain is modern Mapzen/AWS elevation, not a reconstruction of 49 BCE land cover.

## Verification

The same-page comparison also captured an Italian zoom-7.1 transition. The new style changed the visible relief gently there, with no rectangular edge or sea tint. The trial reported no page errors or missing assets. `node tools/offline-atlas-smoke.mjs` loaded MapLibre, all 121 settlement anchors, regional zoom-7 and native zoom-8/9 terrain. Its old locator assertion initially ran before the animated camera reached zoom 7 because zoom-7 tiles are now requested from zoom 6.2; the check now waits for the camera and locator and passes. `node tools/atlas-other-regions-trial.mjs` passed native DEM coverage and source-edge checks for Iberia, Aegean, Gaul and Egypt, then a 390-pixel Simplified Chinese atlas with no horizontal overflow or missing assets. The complete project rule suite and JavaScript syntax checks passed.

This improves specific regional views. Whole-basin art acceptance, historical geography, player judgment, and physical low-end device performance remain open. Starting zoom-7 color earlier may request more already bundled terrain tiles during a regional pan; the visual and smoke checks do not establish a physical-device performance guarantee.

A subsequent [paired performance check](atlas-regional-performance-gate-2026-12-13.md) found that earlier zoom-7 color reduced callback cadence on narrow software rendering. Touch or software browsers now use the former regional transition, while accelerated desktop browsers keep the sharper view. The exact relative cost and device limits are documented there.
