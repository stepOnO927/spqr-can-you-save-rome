# Atlas terrain legend readability · 13 December 2026

## What the current build showed

The terrain sidebar represented all land and elevation with a single gray-green swatch (`#c5c4a7`). The actual terrain uses a pale sand lowland and a green-brown mountain ramp. The swatch did not describe the displayed map. Legend type was 9 px and its color marks were 19 × 8 px on desktop.

## Change

- Both ordinary and location-aware terrain legends now use a four-stop pale-lowland-to-dark-mountain ramp matching the regional elevation palette.
- English and Simplified Chinese labels explicitly describe the direction of the ramp. Local high-resolution terrain retains its more detailed existing legend.
- Legend text is 11 px and swatches are 32 × 11 px. The map data, land/sea mask, faction colors and relief rendering did not change.
- The atlas page advances its CSS and JS cache keys so returning players fetch the new legend and style.

## Review and limits

`node tools/atlas-terrain-legend-smoke.mjs` checks 1440 px and 390 px English/Chinese views, the computed gradient and type size, horizontal overflow, and page/asset errors. It saves settled screenshots under `outputs/atlas-terrain-legend/` (ignored by Git). The phone sidebar is scrollable, so the review scrolls the legend into view before capture.

The full `npm test` suite passed 908/908 rules.

A same-camera experiment halved, then increased the hillshade intensity and reduced color-relief opacity on the Apennines and Aegean views. None materially improved the soft, mottled high-zoom appearance. Those styling variants were not shipped. The change fixes an inaccurate legend and improves its readability; it does not complete the requested whole-map art direction or resolve DEM softness, ancient geography, physical-device performance, or all-map visual acceptance.
