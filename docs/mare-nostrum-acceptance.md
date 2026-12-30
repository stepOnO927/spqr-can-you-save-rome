# Mare Nostrum acceptance replay

## Standard Senate, seed 49049

Run `node tools/natural-multitheater-naval-browser-play.mjs` with the default merchant-route policy. This automated Chrome game started on 2d4a074e before the witness fix. It advanced 120 months and was still active. It issued 17 accepted orders, visited the eastern Mediterranean, Alexandrian waters, Tyrrhenian, Adriatic and Ionian seas and recorded 69 deliveries. The 25 naval reports included 17 merchant expeditions, two lost harbors, one storm, three delays and two pirate clashes. There were no rejected orders, missing resources or page errors. The browser reloaded at months 24 and 60 and checked the Senate fleet snapshots and report IDs.

The merchant run did not encounter a fleet battle between states. The separate bilingual browser scenarios in `node tools/naval-battle-browser-smoke.mjs` covered that interaction after the fix. They also covered troop transport, merger, pirate defeat, pursuit and reserve harbor warnings.

## Phase XVIII checks

The targeted regression run passed 337 tests. The references below distinguish the campaign observation from controlled tests. Unless a file is specified, the automated cases are in [naval.test.js](../test/naval.test.js).

| Requirement | Evidence |
| --- | --- |
| 1. Separate fleets | Independent fleet orders, positions and composition in the opening and connected-zone test |
| 2. Geographic movement | Adjacent sea-zone travel checks and the five-zone run. This does not validate every historical coastline. |
| 3. Construction | Shipyard queue deducts materials, treasury and crew before launch. Loss of the yard cancels work. |
| 4. Maintenance | Reserve changes actual pay and suspends transport until mobilization. |
| 5. Port value | A captured destination diverts food returns. Shipyards use paid repairs. |
| 6. Battle consequences | A defeated convoy aborts landing even with enough surviving capacity. The browser also renders the combat result. |
| 7. Physical transport | transport-research.test.js excludes reserve and uncrewed ships and prevents pooling unrelated squadrons. |
| 8. Interception | A merged convoy survives interception, repairs and retries after enemy withdrawal. |
| 9. Trade | Scarcity changes price and only delivered quantities incur payment. |
| 10. Blockade | A delayed grain delivery causes a dated food shortage. |
| 11. Piracy | A later-zone raid can take only the loaded cargo. |
| 12. Suppression | Patrols can recover stored cargo or lose sailors and fail. |
| 13. Covert support | Witnessed exposure, duplicate witnesses, suppression, legacy and current contracts are tested below. |
| 14. AI | An AI pursuit uses dated evidence and resolves in combat. Coastal relief and relay tests include previous saves. |
| 15. Intelligence | maritime-map-intel.test.js and naval-route-intel.test.js check hidden threats and dated routes. |
| 16. Technology | transport-research.test.js verifies the Ravenna route changes after four months of paid research and reload. |
| 17. Characters | Commanders and port supervisors have travel time, pay, assignment conflicts and operational effects. |
| 18. Languages | English and Chinese panel tests use the same scenarios. |
| 19. Persistence | Browser checkpoints plus fleet, voyage, witness and cargo reload cases. |
| 20. Land warfare | campaign-bugfixes.test.js checks siege outcomes and fortification eligibility. See the [47-month player run](senate-atlas-run.md). |

## A port capture cannot transfer testimony

A merchant departure used to preserve just the month. If a port changed hands while a recent sailing could expose a sponsor, the new ruler inherited the former trader's evidence. A controlled case penalized Caesar instead of Egypt. The departure now retains buyer and seller. An older save can recover those parties from a matching same-month departure receipt. A legacy date with neither party nor receipt still uses port ownership because the historical parties cannot be reconstructed. Independent patrols, voyages and intelligence posts remain eligible witnesses. Repeated evidence from one faction still costs the sponsor four relationship points only once per exposure.

## Boarding readiness

A single merchant ship with no attack power could select boarding and take twelve sailors from a fully crewed enemy squadron without any hull damage. The combat check now revalidates the crew and ship classes at contact, including detached groups and prior saves. Fixed boarding losses follow the same engagement scale as hull damage. Military transports retain their existing defensive armament.

The three cases in [boarding readiness](../test/boarding-readiness.test.js) cover civilian, unmanned and mixed groups. The [browser replay](../tools/naval-battle-browser-smoke.mjs) checks both languages at 390 pixels, a military squadron, merchants, pursuit, piracy and troop transports. The existing commander capture and ransom cases, the full 1,418-test suite and the preview build passed.
