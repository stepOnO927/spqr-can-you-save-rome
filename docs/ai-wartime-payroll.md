# AI wartime payroll decisions

The AI now considers the same emergency discharge order that players can issue. It checks after public reserves and local contributions. The faction must be fighting, in debt, under 45 stability and unable to project a surplus. A single decision must improve the rounded monthly balance. An AI commander waits three campaign months between cuts. Dated receipts survive save upgrades and the transition from 1 BCE to 1 CE.

## Protection of field forces

The AI skips capital sites, assigned garrisons, troops under named commanders, defensive holds, recently captured or contested sites, supply junctions, recent alerts and territories adjacent to a hostile owner. It also skips orders already in progress and sites below 45 loyalty. These checks use friendly readiness, known borders and alerts. The AI uses the existing legal order for payment, available soldiers and contact checks. No new enemy intelligence is exposed.

The minimum remaining field force scales from 6,000 to 12,000 with territory count. This limits a voluntary order. Subsequent battles, hunger, failed supply and desertions can still reduce troop numbers. When multiple cuts restore a surplus, the AI prefers a smaller release. Otherwise it prioritizes the greatest monthly saving.

## Matched campaigns

Run tools/ai-payroll-campaigns.mjs with SPQR_CAESAR_LEVIES set to 3 or 7. Egypt observes with no player decisions. The two Roman commands act autonomously for 120 months after initial setup. Each setting pairs normal starts with paid extra recruiting for Caesar and four Senate levies, on seeds 101, 503 and 2027. Both Roman commands are checked on JSON reload every 24 months. Earlier comparisons used a22d820d. The normal runs repeat across settings.

| Heavy opening seed | Caesar monthly balance at month 24, earlier → updated | Territories, earlier → updated | Soldiers, earlier → updated |
| --- | ---: | ---: | ---: |
| 101 | −13 → −4 | 10 → 15 | 3,946 → 2,967 |
| 503 | −5 → −4 | 10 → 10 | 4,160 → 3,135 |
| 2027 | −13 → −4 | 10 → 15 | 4,300 → 2,967 |

Each heavy opening resulted in three emergency discharges by Caesar. His territorial command still collapsed in all three seeds, as in the earlier runs. The observer continued after the civil war. Negative balances on extinct factions are not evidence of continuing army expenses. These are controlled script results, not player win rates or a general improvement in military outcomes.

The normal and three-levy openings produced no emergency release orders. For both commands, all five recorded snapshots and final measurements matched the baseline for each such opening. There were 24 ten-year executions across the two revisions, including repeated normal controls. The full Node suite passed 953 tests. Focused checks cover legal execution in an AI turn, opposing borders, the Avaricum supply junction, active orders, low loyalty, troop safeguards, reload and the calendar boundary.
