# Reading roads and frontiers

The atlas draws a thin brown base beneath the dashed light road. The line pair at a faction boundary remains separate from the road. The grand-campaign key identifies colored site markers and borders. It no longer calls the diamond a fortification. Fortification information stays in the existing intelligence view.

On wide screens the key occupies the gap between the campaign brief and the current command, with space for the metric scale. At widths of 1000 CSS pixels or less the key follows the mode legend inside the brief. The full-width development browser hides the floating key.

## Coastline check

The original AWMC selection is unchanged. The road display and its click target share a clipped copy generated with `node tools/clip-atlas-roads.mjs --write`. One section of Via Appia between approximately 13.83549 E, 41.15568 N and 13.85388 E, 41.13487 N falls outside the modern land mask. The map omits that interval and explains the gap in both languages. The clipped endpoints describe display geometry only. They do not reconstruct the ancient coast. Via Aemilia and the two Via Flaminia features retain every source coordinate. No army route, price or travel time changed.

## Checks

- `node --test test/republican-roads.test.js` regenerates the display geometry in memory and checks source attribution, retained coordinates, endpoints and land coverage.
- `node tools/map-key-review.mjs` exercises political, military and terrain views between 390 and 1440 CSS pixels, a real Via Flaminia click, the Via Appia gap, the source link color and English/Chinese details. Set SPQR_PREVIEW_URL to repeat against the deployed atlas.
