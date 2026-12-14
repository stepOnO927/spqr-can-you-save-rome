# Exact-shore payload packing — 15 December 2026

The atlas and main map eagerly import the same GSHHG 2.3.7 land and ocean modules. A previous attempt to load them only after first paint made the map briefly blank or blurry on a slow zoom and was reverted. This pass instead keeps both sources eager and changes only their serialized coordinate representation.

`tools/pack-gshhg-coast.mjs` encodes each polygon ring as 10⁻⁷-degree deltas and decodes it back to the same GeoJSON structure at runtime. The generated land has **3,054 polygons / rings and 243,844 positions**; the ocean has **192 polygons, 3,163 rings and 244,702 positions**. All ring and position counts and closed endpoints survive. The maximum coordinate difference from the previous modules is 5.01 × 10⁻⁸ degrees (under roughly 0.6 cm at the equator), and the real-coastline extractor returns the same 3,070 fragments. The GSHHG source, land/sea topology and 49 BCE caveat remain as documented in `map-lab/source/README.md`.

| Both modules together | Previous | Packed | Change |
| --- | ---: | ---: | ---: |
| Decoded JavaScript bytes | 10,657,053 | 3,199,846 | −70.0% |
| Gzip bytes | 2,645,810 | 1,413,069 | −46.6% |
| Brotli bytes | 2,081,151 | 1,233,997 | −40.7% |

The same local 1440-pixel cold-load benchmark charted in 6.71/6.05/5.71 seconds before and 6.62/5.65/6.05 seconds after. **It does not establish a local first-paint speedup**; the map still has terrain and rendering work. The smaller transfer may help a slower connection, but that needs an actual hosted-network measurement.

The matched baseline-versus-packed browser run used the prior Git version of both modules in one context and the new version in another. Once each camera settled, a 650 × 600 map crop was **pixel-identical** at the basin overview, central Italy, the Aegean and Egypt (0 changed RGB channels in 1,170,000 per view). The GSHHG sea-mask and overview-transition browser checks passed; the project rules passed **923/923** and the complete grand browser smoke passed. No game economy, combat, save or coastline style rule changed.

Reproduction: regenerate the raw coast from checked-in GSHHG snapshots with `node tools/build-gshhg-coast.mjs`, then set `SPQR_COAST_PACKED_SHIP=1` and run `node tools/pack-gshhg-coast.mjs`. The packer otherwise writes ignored trial modules. `node tools/compare-packed-coast-browser.mjs` compares the working tree to `HEAD`; after committing, set `SPQR_COAST_BASE_REF=HEAD^` in the current shell to compare against the preceding version.
