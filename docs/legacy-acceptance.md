# Legacy of Rome verification

## Opening retirement

A new grand Senate command starts with 73 territories. Retiring without issuing orders used to grant 120 Laurels for Forty Standards every time a new campaign was created. This also exposed a hidden achievement without playing.

New progress requires at least one completed turn and at least 40 controlled territories, plus a territorial gain in the campaign or 12 elapsed months. The latter uses the existing one-year milestone. This rule keeps peaceful play eligible and applies across factions. It does not revoke saved evidence or previously paid claims. The Museum describes the rule after discovery. Future dates use the campaign calendar with no year zero.

## Phase XVI section 25

Browser runs used isolated Chrome profiles. All tool names below are in tools/. The full-city and scenario tests generated currency through game actions. The cosmetic test used an isolated funded profile to exercise shop controls. No real player profile was edited.

| Item | Verification and observed outcome |
| --- | --- |
| 1 Campaign rewards | legacy-earned-full-city-browser-play.mjs finalized ten separate 36-month Senate campaigns, seeds 14–23. Including the initial 150, their balance was 4,350. |
| 2 No repeated claim | legacy-branch-receipt.mjs loaded two endings of the same run in both interfaces. The first received 180 once. Changing the ending left the original chronicle and balance intact. Immediate retirement in a fresh slot paid zero on both screens. |
| 3 City growth | The full-city test counted three built sites initially and twelve after purchases. |
| 4 Functional buildings | It opened each site, completed the camp drill, Library inquiry, festival, court case, intelligence investigation and palace council, traded at the harbor and curated a display. The arch and archive have separate victory dedication and dated history tests in legacy/legacy.test.js. |
| 5 Curia | Two decisions raised the balance to 4,490. The vote, dismissal, appeal and delayed consequences also have state tests in legacy/legacy.test.js and legacy/grain-docket.test.js. |
| 6 Museum | The browser displayed the earned standard and retained collection rewards. The 33 items in legacy/museum.js span ten categories including the nine required types. The catalog test checks art, bilingual names, descriptions and acquisition notes. |
| 7 Archive | Ten distinct records persisted. The archive tests cover witnessed events, missing old fields, participant casualties, bounded history and replay of an alternate ending. |
| 8 Circus | The full-city test drove a race to completion and verified five standings and the player's place. |
| 9 Last place | The result text identifies the condemned driver being led away. The race tests also verify exclusion on reload. |
| 10 Race payment | The balance change matched the displayed prize and exactly one race receipt persisted. The full-city run finished at 338 after activities. |
| 11 Shop persistence | All purchased districts remained after export and restoration. The scenario checks verify price deductions and ownership. |
| 12 Scenarios | legacy-earned-scenario-browser-play.mjs earned 990 from a new profile and two campaigns, spent 900 on Rubicon, switched views and reloaded February 49 BCE. legacy-earned-thessaly-browser-play.mjs earned 2,670 in six campaigns and spent 1,200 on the palace and 1,100 on Thessaly. It saved and restored July 48 BCE, declined one settlement and saw four battles. The attempted march to Phoinike did not arrive. |
| 13 Cosmetics | legacy-cosmetic-smoke.mjs bought and equipped the eagle and racing blue, reset the banner and equipped it again through the shop. The Chinese atlas screenshot after initial loading showed the eagle only on the player's army and preserved both faction markers. |
| 14 Languages | Both campaign receipts switched languages. The shop, camp and scenario route were exercised in English and Simplified Chinese, including a 390-pixel-wide city. |
| 15 Existing campaign | The full suite passed 1,406 tests. The [previous integrated checks](../NEXT_STEPS.md) covered reports, scouting, combat and ending choices. The two campaign interfaces were exercised again for the retirement fix. |
| 16 Persistence | The city export/import preserved the new buildings, ten campaigns, race, balance and reward records. The profile and purchase tests also exercise reload, archive migration and denied storage. |

## Achievement requirements

- Items 1–4 and 9. test/achievement.test.js checks unrevealed state, empty ending UI in both languages, no permanent reward during play, military victory followed by continuation, collapse, defeat and voluntary retirement. legacy-branch-receipt.mjs checks that loading the earlier live slot removes the ending receipt and achievement list.
- Items 5–8. The category tests check the absence of hidden and legendary entries in live play. The Museum filters campaign objects by ownership. The accession test in legacy/legacy.test.js now uses a recorded capture in February followed by a loss in March. It preserves the original territory count and date in both languages.
- Items 10–14. Repeated opening retirements, a no-action month, the Rubicon start, genuine campaign progress, old saves, replayed finalization, alternate endings and claim keys are covered across the two test files and the browser checks above. One-year survival remains a valid peaceful route to the territorial milestone.

## Intelligence Office follow-up

After sealing the fictional harbor dossier, the player can open the courier inquiry. The two agent files describe different access and potential conflicts of interest. Choosing the ferryman alone cannot locate a copied register entry. Consulting the second agent costs ten Laurels once. A prior public accusation raises the reputational cost of an unsupported charge. The archive preserves testimony, dates, ruling and actual political changes in the existing profile. No active campaign data or repeatable coin reward is involved.

The [case tests](../legacy/courier.test.js) exercise both contacts, paid and unpaid investigation and all three rulings across export and import. The [Chrome route](../tools/legacy-activity-archive-smoke.mjs) begins on desktop, resumes at 390 pixels, checks Chinese and English archival views, and reloads after closure. The build and all 1,420 tests passed.
