# Close-map sea and shoreline trial — 5 December 2026

The live detailed atlas was compared at identical 1440 × 900 cameras over the Adriatic (zoom 8.25) and Ariminum (zoom 9.05). All captures entered a real Senate campaign and switched to Terrain mode. Neither experiment is shipped.

- Extending the eight 2048-pixel overview sea images past zoom 7.5 gave the close sea a broad modern depth tint, but enlarged the raster's GSHHG shoreline into a second bright edge beside the exact vector coast. It also exposed a diagonal image-piece seam. This is unsuitable for a detailed map; the existing zoom cutoff is retained.
- Widening and brightening the existing coastal halo made thin polygon segments flare into jagged white spikes, particularly around Adriatic islands. The existing restrained halo is retained.
- A previous trial removed older shadow layers or strengthened the native shadow. The former barely changed detail and the latter recreated the crumpled-metal effect. The renderer already selects a single active hillshade layer; shadow stacking is not the cause.

The playable atlas now says exactly where the depth-color treatment applies. Regional sea colors are a qualitative rendering of modern Natural Earth bathymetry; the close sea is deliberately one color. Neither is a 49 BCE sounding or naval intelligence report. English and Chinese Terrain, Political, Military and Maritime notes now communicate the scale distinction.

Geometry checks remained clean: all 121 city markers are on the displayed GSHHG land mask, and the sampled 40 coastal operational catchments have no area in the displayed modern sea. This validates display alignment, not the exact 49 BCE coastline. The remaining visual task is a new close-range land and sea rendering source with enough local detail, measured on real devices, followed by historical geography and player art review. The rejected experiments and matched screenshots remain in ignored `outputs/`.
