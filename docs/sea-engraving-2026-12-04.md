# Basin sea engraving review — 4 December 2026

The existing overview texture showed dense repeated horizontal marks, especially west of Iberia and south of Italy. At a fixed 1440 × 900 basin view, they made the water resemble scratched foil. The sea and land fills, shoreline geometry, political color and map labels were already legible.

The decorative sea-engraving tile now draws 70 paired marks instead of 130, with shorter lengths, wider separation and slightly lower alpha. This affects only the overview ocean pattern at zoom 3.6–7; close-sea paper grain, GSHHG land/ocean masks, ports, armies and ownership colors are unchanged. The marks do not encode depth or currents.

Visual review compared the old and new whole-basin render at the same camera. The new image retains a subtle sea-chart texture while removing much of the scratched-metal impression. The Mediterranean and Chinese 390-pixel maritime captures were also inspected. `node tools/atlas-sea-engraving-review.mjs` passed terrain, political, military and maritime modes, confirmed ocean-only clipping, checked the local-zoom fade, and reported zero page errors or missing same-origin assets. Images are in ignored local `outputs/atlas-sea-engraving-review/`.

This is a small art correction, not a completed whole-basin visual acceptance pass. Coastline historical uncertainty, close-view terrain texture and additional mobile hardware still need review.
