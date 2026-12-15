# Grand-map civilian and court routes — 15 December 2026

The 121-territory campaign retained two legacy route lookups after its map conversion. In a fresh Standard Senate campaign, Cicero starts in Roma and the friendly neighboring Tibur is `t017`. The travel preview previously returned `route` because it searched the old theater graph, which has no `t017`. Civilian journey confirmation was consequently unavailable. Envoy and audience duration estimates likewise searched that old graph; a court one edge away on the grand map received the two-month unreachable-distance penalty.

`previewPersonTravel` and `missionDuration` now choose the same active route set as the campaign: `GRAND_ROUTES` for a grand-map save, `ROUTES` for an older theater-map save. Existing route costs, terrain delays, wartime closures and the rule that foreign information remains uncertain are unchanged. No save field or migration is required.

Regression coverage checks a paid Roma–Tibur journey through both monthly legs, an adjacent grand-map court estimate after save upgrade, and the English and Simplified Chinese character-panel preview and confirmation. The focused character-system and character UI suites pass. This is a route-graph repair; it does not certify all historical civilian itineraries or the remaining long-campaign and map-art work.
