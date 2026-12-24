# Local political color and the Ariminum approach

At local zoom the campaign outline and modern coastline diverge. Painting the raw catchment polygons produced a rectangular gap near Ravenna and triangular patches near Ancona. The map now softens the control field at half the overview raster resolution, under the fully opaque ocean from zoom 7.5. The lighter wash retains relief and the two inward border strokes identify the controlling sides. Overview rendering still uses the land mask. Selection, ownership and roads keep their original geometry.

Modern Savio and Marecchia centerlines enter from zoom 7.35. Their provenance is unchanged. The approximate Rubicon annotation folds between them at intermediate scales. No new channel has been asserted for antiquity. The Italian elevation key now follows contour lines intersecting the viewport even when the Ravenna shore reference is visible.

## Checks

Run `node tools/political-land-wash-browser-smoke.mjs` for English desktop, Chinese phone and unavailable mask checks. At zoom 7.8 the local test sampled the two sides of the border and a point in the Adriatic. The sea pixel stayed at RGB (74, 126, 130) with the new tint enabled or disabled. Both land samples changed. Both river lines were rendered and neither intersected the annotation. The test also checks seven modes, loading a change of owner and refreshing both raster sources.

Run `node tools/offline-atlas-smoke.mjs` to check the offline atlas. Startup readiness now uses the installed campaign layer, settlement markers and loaded tiles. The start sheet can conceal a stale loading message. The bilingual Italy contour check exposed the conflict with the Po coastline key.

The tint is a visual aid to control. Its soft outer edge is approximate. A sample of the Adriatic does not establish the accuracy of all historical shorelines.

## Northern Italy and the limits of control

At regional scale the field north of the Po used to end in rectangular steps. The atlas subtracts the union of playable cells from the land mask, then softens the resulting inland margin. The margin only reduces opacity inside the original footprint. Adjacent powers share no such margin. Coast clipping is still applied last. This display change leaves movement, territory, port selection and military information untouched.

Run node tools/atlas-margin-browser.mjs to sample the real browser raster across the Po plain, Sardinia, Lake Garda, the Tyrrhenian Sea and Rome before and after a change of owner. The same test checks the full command strip across 14 widths in both languages. Run node tools/political-land-wash-browser-smoke.mjs for the rendered map, local rivers, seven modes, ownership changes and missing assets.
