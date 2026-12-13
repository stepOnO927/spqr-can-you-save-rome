# Phase XVIII current acceptance and a ten-year sea-command contrast

This checks the original Phase XVIII attachment's twenty numbered acceptance items against the current independent branch. A passing rule proves its specified mechanism, not the entire sea economy's strategic balance. Current checks: `node --test test/naval.test.js` **193/193**; `npm test` **902/902**. The current actual-interface Standard Senate route used ordinary opening resources, seed 2027, 120 monthly advances, and manual save reloads at months 24 and 60. It accepted 22 fleet orders, visited six sea zones, recorded 69 delivered merchant loads and 31 sea reports, including two pirate clashes, with no rejected order, page exception or missing local asset. It issued patrols, not a blockade, on its late Adriatic returns.

The player's late patrols produced **zero warship battles**. Retrospective audit of the opposing AI found Caesar's Adriatic squadron in reserve for 113 of 120 months, active for seven opening months; Caesarian treasury ranged 0–167¤ and ended at 35¤. The Senate controlled 44 territories at month 120, Caesar 57, while the naval-only player retained 2,687¤. These facts explain one command path; they do not prove that the AI sees hidden fleets, that fleet combat is absent or that the treasury is a general economy bug.

A separate normal-resource engine route with the **same seed** ordered a blockade of Caesarian Cisalpine Gaul whenever its original squadron was docked, repaired and supplied enough to act. It made three sorties and fought three real Adriatic fleet battles by month 34. Caesar won each. The Senate lost its two triremes across the second and third battles; its remaining transport could no longer exert blockade power. A stores shortage ended one intervening station with a dated return report. The route completed annual save upgrades through month 120. This is a different player policy, **not** a perfectly controlled battle-frequency experiment: combat changes random draws and later AI choices.

| Original acceptance item | Current direct evidence | Remaining limit |
| --- | --- | --- |
| 1. Independent fleets | `test/naval.test.js`: separate fleets and armies | No structural gap observed. |
| 2. Geographic sea routes | Connected-zone, Atlantic/Marmara and convoy-route rules | Period-specific route geography still needs review. |
| 3. Costly, timed shipbuilding | Shipyard price, material, crew, worker, time and cancellation rules | Natural multi-court investment pacing remains open. |
| 4. Fleet maintenance | Fleet budget, reserve and repair rules | Long-war affordability remains open. |
| 5. Strategic ports | Capture, blockade, shipyard and convoy-supply rules | Port value across varied human strategies remains open. |
| 6. Naval combat | Three actual seed-2027 blockade battles; tactic and loss rules | Natural contact frequency remains open. |
| 7. Vessel-gated transport | Army convoy capacity and embarkation rules | Broader amphibious AI frequency remains open. |
| 8. Interceptable transport | Actual convoy interception/disruption rules | More unprepared player routes remain open. |
| 9. Economic trade transfers | 69 delivered loads in the browser route; finite cargo/payment rules | Trade value against land-tax wealth remains open. |
| 10. Blockade disrupts trade | Cargo-waiting and grain-shortage rules | The opening Cisalpine target has no modeled merchant corridor; its blockade affects food and supply instead. |
| 11. Piracy risk | Two actual pirate clashes; finite stolen-cargo rules | Frequency and economic weight remain open. |
| 12. Pirate suppression | Patrol-loss, recovery and security rules | Human-paced returns remain open. |
| 13. Covert pirate consequences | Sponsorship, scandal, diplomacy and saved-claim rules | Longer rival responses remain open. |
| 14. AI uses fleets | AI escort, pursuit, blockade, convoy and reserve rules; 120-month trace | Natural warship contact was sparse in the observed policy. |
| 15. Naval fog of war | Dated approximate sightings, pursuit expiry and hidden-position rules | More complex multi-fleet human play remains open. |
| 16. Naval technology effects | Material unlock and naval-idea effect rules and paid audits | Whole-tree war balance remains open. |
| 17. Naval characters/jobs | Paid appointment, salary, travel, dismissal, skill and capture rules | Long-career balance remains open. |
| 18. English/Chinese | Existing bilingual naval browser reports and current live-interface route | This route did not re-open every report in both languages. |
| 19. Save/load | Two manual browser reloads, annual engine upgrades and focused naval migration rules | Additional older midwar saves remain open. |
| 20. Land warfare still works | 902 current project rules and actual long routes where territory changes | A full combined-arms human acceptance campaign is still required. |

The original Stage F asks for a 36-month campaign and both maritime and land-based factions. Existing Senate and Caesar long-browser routes cover those starts, but no available sample proves that sea control is consistently decisive across AI courts, mixed strategies and long wars. Phase XVIII therefore remains **partially accepted**, with the greatest open risks being contact frequency, commerce weight, combined-arms player choice and historical geography. The seed-2027 audit files are reproducible with `SPQR_NAVAL_TEST_SEED=2027 SPQR_NAVAL_POLICY=contest-adriatic SPQR_NAVAL_MONTHS=120 node tools/natural-multitheater-naval-browser-play.mjs` and `SPQR_BLOCKADE_SEEDS=2027 SPQR_BLOCKADE_MONTHS=120 node tools/player-naval-blockade-campaign.mjs`; their detailed output stays in ignored `outputs/`.

## Current-build 36-month amphibious replay

The actual atlas route `tools/senate-natural-amphibious-browser-play.mjs` was rerun twice on this build with ordinary Standard Senate resources. Both routes transported the opening 5,200 Italian levies to Iader, scouted Caesar-held Aquileia, then ordered the sea attack through the pre-battle screen. Both took Aquileia, resolved two land battles, changed English/Chinese at months 12 and 24, restored a manual save at month 18, and finished month 36 with no page exception or missing local asset. The fleet/army voyage link and unique naval report IDs passed the script's ongoing integrity checks.

| Player sea policy | Accepted fleet orders | Months Ravenna was blockaded | Merchant cargo delivered | Hostile warship battles |
| --- | ---: | ---: | ---: | ---: |
| Patrol and escort | 6 | 0 | 38 | 0 |
| Ravenna blockade | 5 | 9 | 36 | 0 |

Ravenna has no modeled merchant corridor, so the two-unit cargo difference is not evidence that the blockade caused trade loss. The route verifies a usable combined land/sea sequence on the current UI and an actual nine-month blockade; it does not close the strategic-weight or natural warship-contact questions. The detailed replay JSON remains under ignored `outputs/senate-natural-amphibious/`.
