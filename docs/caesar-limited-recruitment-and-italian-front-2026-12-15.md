# Caesar limited recruitment and Italian-front play — 15 December 2026

## Same-seed player routes

The Standard Caesar seed-8191 actual-interface play harness compared troop replacement and a continuing central-Italian attack route. Every order passed through the playable map, pre-battle screen, naval panel or economy controls. The policy used visible ownership and legal destination options; saved state was read after turns for audit snapshots only.

| Policy | Observed result | Military and economic record |
| --- | --- | --- |
| No reinforcements; one irrigation; reserve/recover fleets | Terminal defeat at month 19 | Both field armies gone by month 7 despite 118¤ in treasury and 74 food; nine Caesar territories at defeat. Four attacks, three scouting orders and seven battles. |
| At most two reinforcements; one irrigation; reserve/recover fleets; original fixed route | Voluntary end after month 72, no victory | The armies survived the opening and Caesar held Roma at month 13 with 107¤, 24 food and 54 stability. At month 72 Roma was Senate-held; Caesar retained 23 territories, had -3¤ and 118 food. Eleven attacks, seven scouting orders and fourteen battles. The scripted XIII Legion largely stopped choosing new targets after Ostia, so this is a survival route, not a complete active strategy. |
| Same two-reinforcement economy; continue attacking legal, publicly enemy-held Italian sites | Voluntary end after month 36, no victory | Caesar held Roma and 39 territories, with 63¤, 72 food and 50 stability. There were 17 attacks, ten scouting orders and ten battles. Four civil-settlement proposals met the public terms and were rejected by the private acceptance check. |

The second route held a substantially healthier treasury than the earlier three-irrigation/four-reinforcement fiscal route, but lost the Italian front later. It also showed a limitation of the test policy: after its fixed route ended at Ostia, it did not take further deliberate Italian targets while Roma remained friendly. The third route corrected only that player-policy limitation. It chose nearby hostile sites from map ownership and the enabled order picker, then continued the existing intelligence and attack assessment flow. At month 19 the Senate held 64 of its original 73 territories, exactly the nine-loss public threshold; Caesar held Roma, had 54 stability and 75¤. A proposal was possible, but the opponent's unrevealed field condition prevented acceptance. The active route and fixed route diverged after the opening, so their later outcomes cannot be treated as a one-variable balance experiment.

All three routes had zero browser page errors and zero missing same-origin assets. Each ended through the formal campaign ending and debrief; the 19-month route was a terminal military defeat, and the 36- and 72-month limits were voluntary endings. The ignored run artifacts are under `outputs/caesar-active-browser-fleet-recovery-{lean-reserve-food-settlement-dec15,limited-recruit-reserve-food-dec15,active-italian-front-dec15}/`.

## What this changes

The play harness accepts a bounded reinforcement count and an optional continued Italian front, and logs public settlement terms alongside own legitimacy. The shipped game rules remain unchanged. The new result shows a real resource tradeoff: no replacements lost the army quickly; limited replacements held the front and produced a viable-looking 36-month economy, but a proposed civil peace was uncertain and victory unproven.

Next, run the active policy longer and across more seeds, and inspect why its Roman core can change hands while both factions hold large field armies. An actual human-paced bilingual route should judge whether the economic choices and peace feedback are understandable. This does not close overall Standard balance, autonomous naval action, map art, Legacy city pacing or historical review.
