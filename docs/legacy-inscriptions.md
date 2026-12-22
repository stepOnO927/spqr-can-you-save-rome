# Permanent campaign inscriptions and settlement

The Museum shows campaign rubbings under All galleries and Roman Daily Life. A formal ending is required, including after a victory that the player continued. Only completed inscriptions attributed to that player are recorded. Losing the territory does not change authorship. A captured enemy monument does not become the conqueror's dedication. Each display keeps the submitted text, original place, faction and date. It does not add a second currency reward.

Rubbings are separate from the rolling 50 or 100 campaign entries. Opening a matching, completed save can populate an older archive record once. If the record has already left the archive and the campaign was previously settled, importing an alternative ending cannot reopen rewards or create a new exhibit. No attempt is made to reconstruct a lost inscription from a summary alone.

The reward ledger now admits achievement payments only at first settlement. The previous path could still pay for new milestones after a run left the archive. A four-year replay of a previously retired Egyptian command yielded an extra 300 Laurels. The tests also exercise alternate results on the same date and preserve existing archive repair.

Expanded archives with 80 battles per run can exceed the former 2,000,000-byte import limit just from indentation. Exports now use compact JSON. The city file picker and parser use an 8 MiB limit measured in UTF-8 bytes. Browser local storage limits still apply.

- Run `node --test test/legacy-stones.test.js legacy/legacy.test.js test/achievement.test.js` for settlement and archive compatibility.
- Run `node tools/legacy-stones-browser.mjs` for an indented 100-run backup, reload, gallery navigation, English desktop and Chinese mobile, and a downloaded compact backup. The fixture builds an inscribed monument through the normal order and supplies the museum and large archive for the import test.
