# Sea graticule cartography pass — 2 December 2026

The whole-Mediterranean atlas has a clear modern coast and separate land/sea colors, but its broad, flat water surface offered little geographic orientation. A paired 1440 × 900 overview trial at 16°E, 37°N, zoom 4.2 compared the existing image with a faint five-degree graticule. The trial remained legible in both English and Simplified Chinese. The grid gives the open sea a restrained chart texture without claiming measured depth or an ancient sailing route.

`tools/build-sea-graticule.mjs` clips modern five-degree latitude and longitude lines to the same bundled GSHHG ocean mask used by the atlas. The generated `sea-graticule.js` has 120 short line features, 20,062 bytes uncompressed and 2,595 bytes gzip compressed. The builder checks three interior points on every segment against the sea polygons. Major and minor dotted lines are drawn above the final sea fill, below the coast finish, and fade out by zoom 6, before local battlefield and port inspection. The bilingual map note identifies them as modern coordinates, not ancient routes. No coastline, height, territory, movement, intelligence, simulation or save rule changed.

Verification on the independent local build:

- The builder completed its sea-mask checks. `tools/sea-graticule-review.mjs` rendered matched English and Chinese overview screenshots with the grid switched off and on, checked all four map modes' note, and recorded no page errors or missing assets.
- `tools/map-focus-review.mjs` passed at 1440 × 900 in English and 390 × 844 in Chinese for the full basin. The mobile screenshot retained the sea name, coast and city labels without crowding from the grid.
- `tools/map-focus-review.mjs` passed the normal Italian opening view. `tools/offline-atlas-smoke.mjs` loaded 121 settlements and the regional and close relief sources through zoom 9.

The new marks are intentionally subtle and disappear locally. This is one regional orientation and art improvement, not completion of the requested whole-basin map redesign. Historical-geography reconciliation, sharper close views at additional sites, low-end device checks and player visual acceptance remain open.
