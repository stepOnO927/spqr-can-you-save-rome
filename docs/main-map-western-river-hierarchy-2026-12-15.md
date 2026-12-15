# Western Mediterranean river hierarchy

The strategic opening map used Natural Earth's rank 1–4 waterways. That omitted the Po, Rhône and Ebro, all rank 5–6 in the bundled data, even though their corridors orient the Italian and western Mediterranean campaigns. The closer map drew them, creating a visible jump in geography on zoom.

The opening view now retains those three named courses alongside its existing rank 1–4 rivers. A restrained blue line emphasizes them in both Political and Terrain modes. The closer view still draws its broader rank 1–6 network. Trial river captions crossed Cisalpine and Spanish province titles, so the released change uses clear courses without the captions. The land mask, coast, territory polygons, army markers and simulation are unchanged.

These are present-day Natural Earth centerlines used for geographic orientation, **not** reconstructed 49 BCE channels or navigable routes. The existing map credit continues to identify modern water data and approximate operational borders. The separate historical waterway filter still excludes later canals.

Verification: `node --test test/physical-map.test.js` (3/3), `node tools/main-map-sea-label-smoke.mjs` (English/Chinese sea labels, modes, zoom, mobile), `node tools/grand-browser-smoke.mjs` (121 territories, campaign/atlas route, zoom, no page errors), and `git diff --check` passed. I visually reviewed the English terrain screenshot in `outputs/grand-terrain.png` and the Chinese terrain screenshot in `outputs/main-map-sea-terrain-zh.png` during the caption trial. The latter was taken before captions were removed; the shipped map contains no river captions.

The full `node --test` run passed 933/933 rules. After pushing, Vercel marked the exact commit ready and the public preview opened in the in-app browser: 121 operational areas, a nonempty highlighted-river path, sea names and the Chinese Terrain map rendered. The local command-line browser could not complete the hosted request, so that hosted check used the separate in-app browser.

This fixes a concrete blank-river gap. The modern coastline, whole-map art direction, sourced ancient geography and real low-end device performance remain open.
