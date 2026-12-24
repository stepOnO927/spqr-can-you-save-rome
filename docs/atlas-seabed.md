# Interactive atlas water

The previous overview blended fixed depth polygons with an 18-pixel blur. The depth coverage ended abruptly near 60 degrees east. The new builder decodes modern Mapzen Terrarium samples before assigning colors, draws the continuous field in Web Mercator and crops the result to the same ten panels as the land. This pass read 631 zoom-seven elevation tiles and filled gaps from 15 zoom-six tiles. The palette is schematic and cannot establish navigability in antiquity.

The Caspian is an inland polygon. Its decorative wash uses projected distance to the Natural Earth shore. The one-degree and five-degree lines are modern reference grids. They carry no naval information. The English names for the Iberian Peninsula and Caspian Sea wrap at small scales.

## Reproduction

From the project root with Chrome and Playwright available, run these commands in order.

```
node tools/build-overview-coast.mjs --sea-only
node tools/convert-overview-coast-webp.mjs --sea-only
node tools/build-sea-graticule.mjs --caspian
node tools/build-caspian-wash.mjs
node --test test/physical-map.test.js
node tools/caspian-map-smoke.mjs
node tools/atlas-region-label-review.mjs
node tools/atlas-terrain-legend-smoke.mjs
```

The sea-only pass retains alpha from the existing PNGs or a supplied --mask-dir. Do a full mask rebuild if the underlying coastline changes. Against c7fd182d all 37,748,736 WebP alpha samples matched across ten panels. The encoded marine panels total 414,840 bytes. The browser checks covered terrain and political water, label visibility and legends at desktop and mobile sizes. They did not test physical mobile devices.

[English eastern overview](atlas-eastern-overview.png) · [Chinese Italian peninsula](atlas-italy-phone.png)
