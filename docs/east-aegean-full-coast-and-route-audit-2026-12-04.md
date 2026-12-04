# East Aegean coastline and sailing-route audit — 4 December 2026

## Geographic source and visual change

The close atlas around Smyrna and the eastern Aegean still used the broader high-resolution GSHHG coast while Attica, Italy and Sicily had full-resolution local crops. At zoom 9.1, western Anatolian bays and some islands were conspicuously angular. I downloaded the official [GSHHG 2.3.7 shapefile release](https://github.com/GenericMappingTools/gshhg-gmt/releases/tag/2.3.7) and verified its SHA-256, `8dbbe7e071e77e9e75f2d639239099ebca8d5c16d6a07df8169729d49f15cf41`, against the project's existing source ledger.

The new, checked-in 971-polygon full-resolution crop covers `[25, 35.5, 31, 41]` in EPSG:4326. Its reproducible SHA-256 is `9804096e82f2e3c3241f334f91dfb8510a03f875c15b8a61d379006cfa302a96`. The new crop script first cuts the huge Eurasian ring with a linear rectangle clip, then normalizes the small result; clipping the original million-vertex ring directly exceeds the geometry library's queue. As a cross-check, the script recut the previously sourced Attica rectangle into exactly 438 polygons, 28,870 vertices and the same total area as its existing asset. The East Aegean crop was repeated and produced the identical hash.

The playable land and sea are rebuilt together from that crop. Six sampled 0.1-degree points that the former mask called sea are now correctly retained as small land areas; no sampled point moved the other way. The main campaign's 121 operational shapes, overview sea/land images and atlas locator were regenerated from the same geometry. In the actual 1440-pixel Chinese political-map browser capture at Smyrna, smaller islands and coves are visible without a rectangular mask edge or a mismatched water color. This is modern cartography: it does not establish the coast, harbor works or sea level in 49 BCE.

## Sailing corrections and verification

The more detailed land mask caught two pre-existing military corridors with overlong land approaches at Smyrna and one merchant segment that crossed a newly retained islet. Both military corridors were recalculated through water; the Aegean textiles route now detours around the islet. No sea-route audit limit was relaxed. The route audits now report 0/41 invalid military routes and 0/12 invalid merchant routes. All 121 settlement anchors remain on modern land, and the 40 checked coastal catchments have zero area outside the modern land mask.

The focused coast/map rules, the complete offline atlas flow, the main campaign browser flow and the full `npm test` suite passed after the asset rebuild. The browser flows include English and Simplified Chinese controls, near/overview views, political/terrain modes, 121 sites and saved campaigns.

The two rendered coast modules together add about 530 KB under gzip. A paired 1920 × 1080 browser measurement on this machine's SwiftShader software renderer served the previous land/sea modules from the former commit while keeping the current UI, then served the new modules. With relief on, pan callback cadence was 2.77 versus 2.45 per second and zoom 2.30 versus 2.33; with relief off, pan was 2.84 versus 2.72 and zoom 4.29 versus 4.30. All 144 terrain/landcover requests succeeded in both runs, with no page errors. These low software-renderer rates are not displayed-frame measurements, and a single paired run cannot establish a reliable performance difference. Hardware-GPU and lower-end-device profiling remain open.

## Remaining map work

This is one regional geographic repair. The whole-basin art direction, other local shorelines and site dates, ancient geography uncertainty and performance across player hardware remain open. The land and sea JavaScript assets are larger after this crop, so lower-end-device profiling remains necessary.
