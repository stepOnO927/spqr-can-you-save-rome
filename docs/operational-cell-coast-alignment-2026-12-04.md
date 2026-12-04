# Operational cell coast alignment — 4 December 2026

The 121 grand-campaign cells were audited against the same GSHHG 2.3.7 modern land mask used by the playable maps. The previous audit checked only cells with added settlement catchments. Across the 119 cells wholly within that mask, 39 cells extended into mapped water, totaling approximately 28,100 km² by the audit's latitude-weighted polygon-area estimate. Examples included Samarobriva, Burdigala, the Nile delta, and west Anatolia. The source outlines and the displayed modern coast came from different datasets.

The polygon builder now clips all 119 in-bounds cells to the common land mask before reconciling overlaps. The full-cell audit reports zero offshore area across those 119 cells. Two Parthian cells, Ecbatana and Susa, extend beyond the land source's 60° E limit. Their eastern outlines remain intact; the audit identifies them as outside coverage instead of misreporting their unmapped eastern area as sea. Extending the land source eastward and reviewing the whole eastern theater remain open.

The new coastline introduced one repeated projected frontier segment. The frontier renderer now deduplicates by the actual rounded screen coordinates. It still retains the two Armenia–Ecbatana shared-edge sections.

Verification: the full Node test suite passed; focused frontier, geometry, coast and physical-map tests passed; the 121 cells were well formed with no positive-area overlap; all 121 settlement anchors stayed on mapped land. Local English and Chinese main-map browser captures had no script errors, label collisions, or land labels placed in water. This is a geometry and color-alignment repair, not acceptance of the full visual redesign or ancient-border accuracy.
