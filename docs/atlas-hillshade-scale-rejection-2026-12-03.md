# Italian hillshade scale trial — rejected

Three fixed cameras were compared after map tiles and the charting overlay had settled: Rome at zoom 7.1, Ariminum at 8.5 and central Apennines at 9.05. At each camera the same already-loaded atlas rendered the current hillshade, a one-level-coarser DEM hillshade and then the original again. The original and restored PNGs were byte-identical at all three locations, so the comparison did not confuse a delayed elevation tile with a style effect. All sources loaded without page errors.

The lower-resolution shadow slightly softened the high-frequency terrain texture at Ariminum and the close Apennines, but it left the dominant color bands and contour tangle almost unchanged. At Rome there was barely a visible difference. The trial was rejected: switching the default hillshade scale would lose local detail without producing the requested clear, attractive map. No map style or terrain source was changed. The nine local screenshots remain under ignored `outputs/atlas-hillshade-scale-trial/` for visual review.

The next art pass should address the combined elevation palette, contour hierarchy and label balance at basin and close scales in one visual design, while preserving sourced geographic shape and the distinct sea mask. This is an observation, not visual acceptance of the current map.
