# Main campaign army and place labels — 4 December 2026

The prior 390-pixel Italian view drew Ravenna's name directly beneath a neighboring army standard. The place-label sorter avoided other place names but did not reserve space for visible unit badges. Moving the label manually would only solve one opening position.

The map now reserves each visible friendly or reported badge's actual map-space rectangle, including its upper banner space, before placing names. Each place name tries its original side first, then the opposite side and vertical position. If none fits, its selectable site dot and accessible name remain. No enemy position is added to the layout beyond what the player can already see.

`node tools/main-map-sea-label-smoke.mjs` checked rendered label and army rectangles at 390 pixels in English and Chinese and found no intersections. It also passed desktop/phone political and terrain map routes, sea names, and zero page or asset errors. `node --test grand-campaign.test.js` passed 25/25. Visual inspection confirmed Ravenna moved to the free side of its dot without concealing the army. The public build still needs its next upload/recheck, and this local pass does not establish label quality at every zoom level or army configuration.
