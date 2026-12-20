# Territory coverage audit — 1 December 2026

Run `node scripts/audit-territories.mjs` to reproduce the structural counts below.

| Surface | Current model | Classification and gap |
| --- | --- | --- |
| Main campaign | 29 playable theaters, 32 routes | All route ends resolve and all theaters have a route. Theater ownership and movement use `state.regions` and `data.js` IDs. |
| Map Lab | 17 historical polygon features | 16 have associated theater IDs. `roman-extent` has none: it is a broad historical reference overlay, **not** an ownerless playable territory. Galatia and Cimmerian Bosporus have dated Cliopatria outlines with uncertain limits. |
| Playable theaters without historical polygon | `illyricum`, `hanGuanzhong`, `hanHenan`, `hanShu`, `hanHexi`, `shanshanOasis` | These are simulated theaters with anchors. Their historical boundaries are not asserted by current polygon data. |
| Other land visible in Map Lab | Terrain and basemap | No claim of political vacancy or playable coverage is justified. Each area needs sourced classification and a gameplay route before it becomes a territory. |
| Local entities | 13 fixed templates and 23 procedural polity candidate sites | Sourced places include Massilia, Bibracte, Commagene and Italian towns. Procedural candidates vary by seed and difficulty. Neither a site point nor a generated polity claims the entire host theater or a precise border. |
| Han campaign | 94 playable regions, 124 routes | All route ends resolve. The SVG map creates clipped Voronoi cells from region coordinates; 44 regions have extra geometry anchors and the others fall back to their coordinates. Lack of extra anchors does not mean an invisible region. |

## Architectural findings

- The root SVG map renders historical coastlines and schematic theater anchors, while Map Lab uses historical polygons and separate markers. Neither is a complete cadastral map. Its displayed boundaries must not be treated as precise legal borders.
- The single mutable source of theater control is `state.regions[].owner`. Combat, economy, recruitment, AI, knowledge, and saves read it. Before this work, legal title and military occupation were not separately represented.
- Theater records now carry legal title, military occupier, administrative status and control date. Local entities are nested inside their host theater so their sovereignty cannot silently overwrite the theater owner.
- Map Lab's political layer skips historical features without a `regions` association. Clicking a multi-region feature offers theater choices. A polygon association alone must not grant territorial ownership.
- The Han campaign has a distinct engine, military graph and dependency system. Main-campaign territory changes must not silently alter Han saves or claim that its Voronoi borders are surveyed boundaries.

## Implementation order

1. **Implemented:** legal sovereign, occupier and administrative status on theaters, with save migration and a single capture transition.
2. **Implemented:** show those layers in both campaign inspectors while retaining foreign fog of war; occupied tax and administration now have real costs and progression.
3. **Partly implemented:** sourced local places and seed-selected city-states, tribes, microstates and strongmen have local economy, diplomacy, military, occupation and administration rules. Broader faction diplomacy and settlement development remain in the [expansion tracker](WORLD_EXPANSION_PROGRESS.md).
4. Expand the registry and movement graph by region only after classification and historical review. Continue organizations and social interactions through the existing systems.

This audit measures structural coverage, not land area. It deliberately reports no percentage of world land covered.
