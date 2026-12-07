# Sicily overview label placement — 6 December 2026

The current main campaign map was captured again at 1440 × 900, at eastern overview, close terrain, and 390/320-pixel phone widths. Sea and land are distinguishable, but the English basin overview omitted **Sicilia**, even though the island is an important geographic reference. The Chinese label happened to fit. The label's default anchor was the average of four operational site points, close to the Strait of Messina rather than the middle of the island; the geographic collision rule correctly hid an English word that could not fit on land from that anchor.

The island now has an explicit overview name anchor at 14.1°E, 37.5°N, within the playable land outline. No ownership polygon, coast, territory hit target, army, city, historical claim or save data changed. The layout engine can still move or hide the label if a future situation crowds it.

`node tools/grand-label-review.mjs` found 17/23 visible English overview region names rather than 16/23 before the change, and 17/23 Chinese names in both versions. Sicilia is visible in both languages; no displayed regional title overlaps a unit, anchors at sea, or centers in a different operational theater. The eastern view retains 12 English and 12 Chinese displayed titles. The 320/390-pixel checks and the long `node tools/grand-browser-smoke.mjs` route passed with no page errors.

Six other macro titles remain hidden at the western opening because their labels compete with army badges, coast or neighboring regions. Roma remains named as a selectable place. This correction improves one missing geographic anchor; it is not a complete cartographic or ancient-geography review, and the current terrain treatment still needs broader visual acceptance.
