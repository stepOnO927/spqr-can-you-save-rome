# Naval estimates and fleet reconnaissance

The earlier reports placed the actual ship count in the center of an interval. A player could recover most exact counts from that midpoint. New sightings use shared intervals. For example, a trained scout can return the same report for four, five or six warships.

| Observation | All ships | Warships |
| --- | --- | --- |
| Ordinary sighting, battle, untrained reconnaissance | 1–6, 7–12, … | 0–6, 7–12, … |
| Harbor watch | 1–6, 7–12, … | 0–3, 4–6, … |
| Trained reconnaissance | 1–3, 4–6, … | 0–3, 4–6, … |

The first warship interval includes zero because a convoy can be unarmed. Every trained interval fits inside a single ordinary interval. A repeat observation of an unchanged fleet cannot sharpen a trained estimate by intersecting two different interval offsets. The intelligence idea and officer still share a single detection bonus of 15 percentage points, capped at 90%. Both player and AI use dated reports. Wider upper limits may affect AI risk decisions.

Enemy ship losses use groups of three starting at zero. Friendly losses remain exact. Previously recorded sightings retain their original values across save upgrades. These rules cover player displays and AI observations. Offline simulation saves still contain the complete game state.

## Checks

- `node --test test/naval-estimates.test.js` compares sightings from 1 through 18 hostile warships with and without training, including save upgrades.
- `node --test test/naval.test.js test/patrol-response.test.js test/troop-escort.test.js` checks real reconnaissance, blockade response, transport screening and battle reports.
- With SPQR_FOG set to 1, run `node tools/hold-browser.mjs`. A prepared Senate opening has three light scout ships and the intelligence policy. The browser issues reconnaissance, advances to February, saves, reloads and checks both ranges on the intelligence tab in English at 1440 pixels and Chinese at 390 pixels.
