# Atlas overview: remove false straight lines near the coast

13 December 2026. A current 1440 × 900 Terrain screenshot at zoom 5.4 showed pale rectangular lines near Calabria and western Greece. They looked like color misregistration or surveyed borders and interrupted the land–sea reading.

## Cause and change

The overview land PNG generator filled GSHHG land polygons and then stroked **every** polygon ring. The map's refined shoreline crops introduce straight artificial edges to those rings. Stroking them drew the crop edges into the finished map. Disabling the terrain shade, sea image and historical province outline separately left the lines visible, isolating the overview land image as the cause.

The generator now fills the same land geometry without stroking its rings. The already existing `realCoastline` vector draws only shoreline segments and deliberately omits the crop edges. Ten overview land PNGs were rebuilt; the sea PNGs, GSHHG geometry, gameplay geography, ownership overlays and map controls are unchanged. A new image version makes existing browsers fetch the corrected assets.

## Same-camera review

The two crops below use the same map center (14.5°E, 39.5°N), zoom (5.4), viewport, map mode and screen crop. The before image loads the old land PNGs from the preceding Git commit; the after image loads the rebuilt PNGs. The false vertical and horizontal strokes disappear around the Italian peninsula and Greek coast while the coastline, islands and sea depth colors remain visible.

![Before: straight crop edges on the land image](images/overview-crop-line-before.png)

![After: crop edges removed while the shoreline remains](images/overview-crop-line-after.png)

`tools/overview-coast-smoke.mjs` passed in English and Chinese at zooms 5.78, 5.92, 6.48, 6.52, 6.89 and 6.91: land and sea stayed distinguishable, labels did not collide and political map cells remained clickable. `tools/atlas-sea-review.mjs` captured the basin, Mediterranean, Italy and Adriatic Terrain views with no page exceptions or missing local assets. This fixes one visible artifact; the broader map art direction, historical coast reconstruction and low-end device performance still need separate review.
