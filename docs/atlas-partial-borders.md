# Borders after coastal clipping

On b6484e0b, a border required identical endpoints on both territory rings. Coast clipping and relief masks often split one side into several segments. The atlas now intersects collinear segments facing opposite ways, using the original endpoints and retaining ring order. The build also uses these contacts to keep adjacent cells joined while fitting relief.

An initial sweep found 45 additional segments. Eight belonged to the wrong side of the Mediterranean. Six pieces assigned to Panormus and two to Agrigentum lay near Bizerte in northern Tunisia. The generator now merges those detached pieces into Utica without drawing a land bridge. Seven other cells changed along their relief masks because the generator can now see their partial contacts. No settlement coordinate, movement link or save identifier changed.

The final geometry keeps every one of the 367 earlier shared segments with its original direction. It adds 37 segments, including 22 between different opening owners. There are 209 pairs of neighboring operational cells with shared lines, up from 205. These visual contacts confer no movement rights.

## Checks

- Run `node tools/audit-site-coast.mjs` for point containment including holes. All 121 anchors were on modern land and inside exactly their own cell.
- Run `node --test test/grand-territory-geometry.test.js test/control-borders.test.js test/frontier-loading.test.js`. The coast check returned zero rounded offshore square kilometers. Among 253 candidate cell pairs no overlap reached the 1e-8 square degree tolerance.
- Run `node tools/build-frontier-ink.mjs` to verify the checked-in shading. Regenerate it with --write after changing the polygons.
- The land and sea route audits checked 190 and 46 routes respectively. No land route exceeded the five-kilometer offshore tolerance. The sea checks allow specified inland port, river, canal and lagoon approaches.
- The political land wash browser test exercised seven modes at English 1440 and Chinese 390 pixels. Rome changed from Senate to Caesar on import. The open-water sample stayed transparent. Borders remained available with shading assets disabled.

The coast is a modern reference. These checks establish internal consistency of the game map. They do not establish exact ancient shorelines, administrative boundaries or the historical precision of each site.
