# Main campaign elevation contour review — 4 December 2026

## Change and source

The whole-basin campaign map now draws restrained 800, 1,600 and 2,400 m contours above its existing elevation raster. The curves are generated from the same 368 bundled Mapzen/AWS Terrarium zoom-7 DEM tiles as `assets/mediterranean-relief-main.webp`; the attribution and tile provenance are in `map-lab/SOURCES.md`. They use the raster's smoothed elevation grid, are generalized for the 1,200 × 650 SVG frame, and are clipped to the map's GSHHG land outline. The three resulting levels retain 163, 86 and 72 lines. No additional network imagery, shoreline or historical border was introduced.

The lines appear only when the basin overview is visible. Political ownership fills, faction frontiers, rivers, lakes, coast, labels and army flags keep their existing ordering; the lines have no pointer events. The modern DEM is a visual orientation aid, not a reconstruction of the terrain in 49 BCE. Relief elevations do not determine army movement or combat.

## Visual choice

Same-camera political and terrain screenshots compared the original map, low-opacity contours and a stronger treatment. The stronger treatment crowded labels and made the Alps and Taurus look striped. The low-opacity treatment made those ranges, the Pyrenees and the Atlas easier to locate while retaining the calm sea and readable faction colors. Its strokes are #574d3a at 0.165, 0.22 and 0.253 opacity, with widths 0.65, 0.8 and 1 SVG units. Close views omit this overview layer and retain their existing regional relief.

## Verification

- Rebuilding the contours with `SPQR_RELIEF_SCALE=2`, `SPQR_RELIEF_FORMAT=webp` and `SPQR_MAIN_CONTOUR_OUTPUT` produced a byte-identical module. The optional contour output rejects scale 1 to avoid silently building a different geometry.
- The focused grand-frontier rules, full Node suite and grand-campaign browser route passed. The browser route exercised map modes, saves, naval actions, language and Legacy. English and Chinese label review, including the 390 px phone layout, reported no map errors, label collisions or land labels at sea.
- The new layer adds 84,801 SVG characters to the roughly 10.94 million-character overview, under 0.8%. In an ABBA sequence of 25 `drawMap` calls per variant, median JavaScript generation time was about 2.14–2.16 ms before and 2.24–2.40 ms after. This measures string generation, not browser painting or input responsiveness.
- A software-rendered browser zoom comparison was abandoned: the old map itself took about 43 seconds for four zoom clicks and delivered around 0.22 animation callbacks per second in that environment. Those numbers cannot isolate the contour layer. Real lower-end-device interaction remains unverified.

This is a visible improvement to the whole-basin relief, not completion of the map's full art and historical-geography review.
