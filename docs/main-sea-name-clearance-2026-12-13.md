# Main campaign map: Mediterranean name clearance

The overview's English `MARE INTERNVM` label crossed the North African coast. The rendered browser glyph box ran from SVG `y=418.73` to `444.91` at the old anchor `y=440`; the coastline check found land at `x=715.36, y=420.73`. This was visible in the playable map and conflicted with the sea/land distinction.

I moved the label ten SVG units south, retaining the original horizontal anchor. The same English glyph box now runs from `y=428.73` to `454.91` and clears the bundled shoreline. The Chinese `地中海` label uses the same anchor and also clears land. The Black Sea names clear their shorelines.

The candidate location was checked against the bundled Mediterranean polygons with a small margin. The browser check then measured the **rendered text bounds** and sampled the land mask across each name. It ran in English and Simplified Chinese, on desktop Political and Terrain maps, and on a 390-pixel mobile view where basin-wide labels are intentionally omitted. No page error or missing asset was reported. The full project rules and grand campaign browser route were run as regression gates.

![Updated English political overview](images/main-sea-name-clearance-2026-12-13.png)

This repairs one coastal label. The broad territory tint shapes, overall map art direction, ancient geography audit and physical-device performance still need review.
