# Recovering a Legacy city

If Legacy cannot parse a local city, finds no familiar profile fields, or sees an unsupported version, it displays a temporary founding city. The warning at the top offers a download of the original text. Purchases and rulings in that temporary view cannot replace the protected record. Campaign settlement also declines to overwrite it. Keep the completed campaign file if settlement fails.

Download the original before choosing Import City. Use a valid city export, not the campaign file. Replacing a protected record requires confirmation. A canceled confirmation, a changed snapshot, an unrecognized file or a failed browser write keeps the previous city. After restoring a compatible backup, reopen the completed campaign to settle it. Already recorded awards retain their claims. Recovery cannot reconstruct history missing from both the damaged record and the backup.

Only the stored snapshot used for the operation can be replaced. This comparison guards against stale pages and asynchronous file reads. It is not a cross-process database transaction. The original download may contain invalid JSON. It is for preservation and diagnosis. Optional display fonts load after the city controls.

## Verification

- node --test legacy/legacy.test.js checks storage denial, invalid and newer records, restored victory rewards and replay.
- node tools/legacy-recovery-browser.mjs checks Chinese phone and English desktop. It holds external fonts pending, compares the downloaded text, rules on a petition, cancels a replacement, restores a backup, reloads and simulates quota exhaustion.
- node tools/legacy-two-tabs.mjs checks purchases, stale input and a campaign outcome posted during a race.
