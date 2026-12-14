# Main campaign sea-stroke cleanup — 14 December 2026

The large campaign map laid a tiled, deterministic wave pattern and a faint straight coordinate grid over its existing sea-depth raster. At overview scale, the marks repeated visibly; at Italian scale, they read as scratches and seams on the water. They were especially distracting beside the narrow Adriatic and the clean coastline. The player had repeatedly reported that the map looked crumpled and unclear.

I captured the same 1440 × 900 campaign camera with four DOM-only layer combinations: original, no waves, no grid, and neither. The water without either overlay kept the dark offshore/shallow-water distinction, the GSHHG coast, land fill, army flags, faction markings, and sea names. Its open water read more cleanly at both the whole-basin and Italian cameras. The trial only hid SVG layers; it did not change the map data or underlying images.

The production grand-map renderer now omits those two SVG layers and the unused wave-pattern generator. The main-map attribution in English and Chinese no longer calls out decorative sea strokes. The detailed atlas still has its separate close-scale chart textures; this change affects the playable main campaign map.

The current build was captured again through the real Caesar campaign route at overview, east, Italian, and 390-pixel Chinese phone cameras. The 6,348 × 2,768 terrain raster loaded, ten phone labels had no reported collision, and the route logged zero page errors or missing assets. The English/Chinese sea-label check reported clear Mediterranean and Black Sea text in the main view. An initial attempt to run two other browser scripts concurrently timed out on navigation; both completed when run individually. The full `npm test` suite and `tools/grand-browser-smoke.mjs` passed afterward. The latter exercised the bilingual entry, political/terrain campaign, atlas, naval, Legacy, saved-scenario and phone routes.

This is one art correction. The main-map land relief is still soft at close scale, and the complete historical geography, whole-basin art direction, and physical-device performance review remain open.
