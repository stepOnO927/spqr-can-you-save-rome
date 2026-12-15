# Main campaign map: direction, sea/land key and scale

15 December 2026. The full-viewport campaign map hid its older footer legend. It now keeps a small parchment cartouche on the map: north arrow, blue sea and pale land swatches, and an approximate distance bar. The distance follows the current map zoom and the latitude at the view's center. The screen layout chooses a bar that fits its width. It is a modern distance guide for a generalized operational map, not a claim about a Republican-era survey.

The first phone trial exposed a real mistake: CSS capped the bar at 70 screen pixels without changing its numeric label. The final version selects a shorter distance at narrow widths, and the browser check compares the declared length with the rendered length. It also checks that the cartouche does not cover the political/terrain/zoom controls.

Screenshots: [English desktop](images/main-map-cartouche-en-1440-2026-12-15.png), [Chinese 390 px phone](images/main-map-cartouche-zh-390-2026-12-15.png), [English 320 px phone](images/main-map-cartouche-en-320-2026-12-15.png). The actual browser route passed Political/Terrain switching, two zoom steps, 121 rendered land cells, readable bilingual labels and no page or same-origin asset errors at all three widths. The cartouche also joins the caption-obstruction check so a settlement name cannot sit visibly beneath it.

The map's political color design, source geography, historical boundary uncertainty, overall art direction and physical-device performance still need work. This is a navigation and legibility increment, not final map acceptance.
