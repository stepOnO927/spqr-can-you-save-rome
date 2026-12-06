# Authentic version 2 save import — 5 December 2026

The fixture [`legacy-v2-caesar.json`](../test/fixtures/legacy-v2-caesar.json) comes from the repository's original `newGame()` in commit `367361fe4b1ae24a5a288a882e03d84afd55cc14`. Its SHA-256 is `719412fa9249fcc6a7d706b87dfdb506abc8d36745bab6657826f91982e1f9bc`. The original save has version 2, 20 regions, 10 armies, Caesar as player and 90¤ in Caesar's treasury. No current-game state was edited into the fixture.

`node tools/legacy-v2-browser-smoke.mjs` imports that file twice through the actual upload control. The current save upgrader adds two historical regional powers, so the *current in-memory legacy layout* has 22 regions before the player chooses whether to convert. The prior migration message hard-coded “22” even for the separate, genuine version 3 file with 24 regions. The bilingual message now reads the upgraded campaign's actual region count and says it is the layout being converted, without claiming that the original file itself had that count.

| Browser path | Observed result |
| --- | --- |
| Chinese, keep legacy map | The dialog displayed 22 current legacy theaters and 121 destination territories. The campaign entered the old map, advanced from month 1 to 2, downloaded a valid `spqr-campaign-v2` save with that date and region count, then transferred to the atlas with 22 theaters. All 10 original army IDs survived; two regional armies were added by upgrade. |
| English, convert to grand map | The dialog displayed the same counts. The conversion entered the 121-territory atlas with all original army IDs, Caesar as player, 90¤ treasury and the old Caesar–Numidia relation. Three visible monthly orders advanced the date to month 4. |

Both routes had zero page exceptions and missing local assets. Their campaign identity stayed identical across independent imports and the downloaded save, so this tested file does not become two Legacy campaigns merely because it was reimported. The test covers a historical version 2 starting save, both migration choices, short continued play, file download and both languages. It does not establish 36-month survival for Caesar, every possible version 2 mid-campaign state, or the historical accuracy of all territory mappings. The separate version 3 Senate campaign covers a 24-theater file and 36 months after conversion.
