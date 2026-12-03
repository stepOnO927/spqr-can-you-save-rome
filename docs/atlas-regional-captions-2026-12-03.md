# Regional captions in the campaign atlas — 3 December 2026

The full Mediterranean map had clear land and sea shapes, but its map-only view offered few broad land names to orient a player between the Iberian Peninsula and the eastern frontier. Phase XV calls for country and regional names at distant zoom. I added six bilingual geographic captions: Gaul, Italy, the Balkan Peninsula, Anatolia, Syria and Egypt. They appear only in the atlas focus view, where command panels are hidden. Italy waits until a closer zoom because its peninsula is too narrow for the word at full-basin scale.

The captions use the existing map typography and neutral ink. Their points were checked against the bundled GSHHG modern land mask. They do not follow, imply or change faction control, campaign territory boundaries or a reconstructed 49 BCE administrative division. “Balkan Peninsula” and “Anatolia” are geographic orientation terms, not new assertions about ancient provincial names.

The map's accessible name still described only Italy and the Adriatic, despite the expanded Mediterranean campaign. It now names the Mediterranean campaign map in English and Simplified Chinese.

Visual review at 1440 × 900 showed that an early Italy position collided with Rome and Ravenna, and an early Greece label extended onto the Aegean. I moved the Italy caption to central southern land for closer views and replaced the broad Greece caption with an inland Balkan geography label at full-basin scale. The accepted English and Chinese full-basin frames and a Chinese 390 × 844 Italy frame are in ignored local `outputs/atlas-region-label-review/`. The route waits for two clear charting frames before capturing so temporary map-loading opacity is not mistaken for the final art.

`tools/atlas-region-label-review.mjs` checks six caption translations/visibility states, land-mask anchors, restoration of the previously selected gameplay map mode, phone overflow, and page/asset errors. The remaining whole-basin art direction, historical-geography review and additional real-device performance checks are still open.
