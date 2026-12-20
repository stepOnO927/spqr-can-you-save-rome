# Mesopotamian river routes

The game uses settlement anchors, modern hydrography and approximate operational corridors. No waypoint here identifies an excavated bridge, a secure ford or the course of a river in 49 BCE.

[Encyclopaedia Iranica on Arbela](https://www.iranicaonline.org/articles/arbela-2/) places the city between the Zab rivers and identifies its role in long-distance travel. Its [Ctesiphon account](https://www.iranicaonline.org/articles/ctesiphon/) discusses the tentative location of the Parthian settlement across the Tigris from Seleucia. The [Classical Quarterly treatment of Arrian](https://www.cambridge.org/core/journals/classical-quarterly/article/athenian-archon-dates-in-arrian/10C431BEC10BED53AD052BE1A5FE8B24) describes an earlier army crossing the Euphrates and approaching the Tigris. That campaign provides a regional comparison only. The western endpoints and the game dates differ.

## Operational rules

| Link | Obstacle in the game | Base months | One completed bridge | Both ends |
| --- | --- | ---: | ---: | ---: |
| Arbela to Antioch | Tigris and Euphrates | 5 | 4 | 3 |
| Arbela to Apamea | Tigris and Euphrates | 5 | 4 | 3 |
| Seleucia to Arbela | Tigris | 2 | 1 | 1 |

The times assume no march policy. On a double crossing each endpoint project supports a different crossing. The benefit is symmetric when marching in reverse. On a single river a second bridge cannot subtract another month. Bridge projects represent engineering capacity along the corridor. The model abstracts away individual river widths, seasonal flow, and minor tributaries.

Seleucia to Arbela now bends east before going north. The old line cut through four modern Tigris meanders, while the new 359 km game line intersects the modern layer once. The Ecbatana and Susa approaches to Seleucia also identify the Tigris. The Susa link already had one unnamed penalty. The [changing Karḵeh drainage](https://www.iranicaonline.org/articles/karkeh-river/) needs separate review before assigning an additional penalty there.

## Checks

- `node --test test/mesopotamian-routes.test.js` gives Parthia control of the western destination and knowledge of bridge engineering. It charges each construction price, waits for completion, reloads after construction and mid-march, and checks arrival plus return estimates.
- `node tools/river-bridge-browser-smoke.mjs` checks 26 route previews and orders in English and Chinese at 1440 and 390 pixels. The browser cases supply the bridges directly to isolate the interface.
- `node tools/river-link-audit.mjs` finds 15 marked links and 54 unmarked intersections by route, including 21 long links. Modern intersections are candidates for study. They cannot establish a historical crossing on their own.
