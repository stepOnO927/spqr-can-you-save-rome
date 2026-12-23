# Scout evidence and the inscription gallery

The first military reconnaissance milestone now uses the earliest delivered scout or probe report in the command's own records. Observation and delivery can be in different months. Reports with an invalid chronology, dates before the campaign or a future delivery cannot award the milestone. Saves with wholly undated early records keep the previous fallback. Existing completed milestones and claims remain untouched.

While playing, military orders still reveal no achievement information. At formal settlement the Museum can show method, place, observation and delivery for new awards. Only the player's own battles are counted when recording a new victory milestone. The count is taken from the retained battle history at victory. A retired campaign with no awards can still contribute a completed inscription.

## Verification

- `node --test test/legacy-dispatch.test.js test/legacy-stones.test.js test/achievement.test.js` covers real scout orders, rejection of premature reports, continued victory, era changes, retirement, defeat, claim identity, profile import and archive rollover.
- `node tools/museum-dispatch-browser.mjs --stone` imports a controlled January state with an inscription and a March dispatch. End the campaign and visit the unbuilt Museum. Only the rubbing appears and the initial 150 Laurel Coins remain.
- `node tools/museum-dispatch-browser.mjs` imports a controlled April state with that delivered dispatch. The review shows the first reconnaissance after retirement. The Museum preserves both dates, the 75-coin claim and a 225 balance after reload. Both browser checks switch to Chinese at 390 pixels. Use `SPQR_PREVIEW_URL` for the live preview.
