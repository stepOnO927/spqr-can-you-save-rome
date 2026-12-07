# Earned Legacy city and completed achievement record — 6 December 2026

## Observed play

- A Standard Senate campaign was simulated for 36 months, imported through the playable atlas, and formally ended through its interface. The Legacy profile received 420 campaign Laurels plus the one-time 150 founder grant. Importing and ending the same save again left the balance at 570. The player then bought the Camp, completed its drill and two Curia petitions, bought the Museum, and finished with 335 Laurels and five visible sites. English and Chinese, reload, and Museum curation passed without page or local-asset errors.
- Ten distinct 36-month Standard Senate campaigns earned 4,200 campaign Laurels, reaching 4,350 with the one-time founder grant. Their endings and rewards were recorded once each. Through the actual Legacy shop, two Curia petitions and curator rewards made all twelve city sites affordable; 15 Laurels remained immediately after construction. All twelve sites opened their systems. Camp, Library, Temple, Court, Intelligence, Palace, Harbor, Museum and a completed chariot race produced subsequent persistent city records; the balance after these activities was 338. Chinese, narrow phone width, reload, profile export and import passed without page or asset errors. The 360 campaign months were advanced in the engine, rather than clicking 360 separate End Turn controls.

## Defect and correction

The Museum's earned achievement cards labeled every date “BCE” and showed only generic text, despite the saved milestone recording its date and evidence. A later-era completed achievement would therefore have a wrong era, and players could not see the concrete campaign figure behind a revealed milestone.

The cards now format BCE and CE dates in English and Simplified Chinese and show saved, completed-campaign evidence when present: territory and battle counts, surviving months, military reconnaissance, or objective completion turn. The Museum still reads only the permanent profile's revealed achievements after campaign finalization. Reward calculation, private in-campaign milestones and save shape did not change.

## Verification and limits

- `node tools/legacy-earned-progression-browser-smoke.mjs` passed with 36 actual simulation months, a formal interface ending, no duplicate claim, the bilingual evidence display, reload, and a later-era display fixture.
- `node tools/legacy-earned-full-city-browser-play.mjs` passed the 10-campaign earned profile, twelve purchases, city activities, chariot finish, Chinese phone layout and profile round trip.
- `node tools/objective-achievement-browser-smoke.mjs` confirmed objective names stayed private before ending and appeared correctly after ending in both languages and after reload.
- `npm test` passed 888/888 rules.

These routes demonstrate affordability and persistence, not whether ten similar campaigns are engaging at human pace. More varied endings, long-run reward tuning, and human visual acceptance of the city remain open. The CE fixture tests display formatting; the current 49 BCE campaigns did not run across the era boundary.
