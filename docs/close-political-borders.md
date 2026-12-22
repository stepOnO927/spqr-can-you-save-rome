# Close political borders

The overview wash covers a broad Mercator rectangle. At regional zoom its pixels are much wider than the paired faction strokes. Enlarging the operational cell fills instead produced straight wedges near Ravenna and the Strait of Messina where the campaign has no claim to the shoreline. These are approximate gameplay boundaries.

The atlas now fades out the overview color by zoom 7.15. Eight nested strips of decreasing opacity follow each side of a shared contact in political, military and maritime modes. Each strip is intersected with the corresponding operational polygon. Matching owners and gaps have no strip. Ownership changes recolor the geometry using public political control only. Terrain, supply, economy and stability retain the paired lines without the extra shading.

The two source files load independently of the border lines. If the raster mask fails, an overview made from the existing land polygons remains available. It may show angular edges at regional zoom. If the additional shading file fails, the base border and ownership changes remain functional.

## Verification

- Run `node tools/build-frontier-ink.mjs` to recompute the 205 contact pairs and compare them to the bundled geometry. Pass `--write` to refresh it after an operational map change.
- Run `node --test test/control-borders.test.js` to check winding, holes, ownership, missing contacts and the owner of each strip.
- Run `node tools/political-land-wash-browser-smoke.mjs` for desktop English and mobile Chinese, an imported capture of Rome, the close Rubicon view and blocked map assets. The optional SPQR_PREVIEW_URL is the preview origin.
