# Museum inspection

The Museum now has distinct pictures for 33 objects. An owned object opens a large view with its acquisition condition and any reference link. Arrow keys or Previous and Next stay within the current gallery and the owned collection. Escape or Close returns to the same collection. Collection cards for unearned campaign memorabilia remain absent.

Campaign records on the standard, laurel coin and victory map use the dates and evidence of completed milestones. Caesar and Pompey displays also check the faction and winning result against the archive or retained triumph. A missing record does not create a fictional date. Inspection never writes to the profile or reads an active campaign. The map picture is illustrative.

- Run node tools/museum-curation-browser-smoke.mjs for building access, saved displays, locked items, scoped navigation, decoding all images and a complete English inspection loop. The full-set check uses a disposable browser profile.
- Run node tools/legacy-active-victory-progression-browser-play.mjs with SPQR_LEGACY_ACTIVE_SAVE pointing to an unfinalized Senate victory save with a reconnaissance milestone. The local default file from a later run did not contain a victory. Verification used the existing outputs/senate-recovered-247.json instead. This is an old-save compatibility test. Retirement after 247 months credited 1,075 coins once. The player bought buildings, completed activities, reloaded with 40 coins, and reviewed the victory map and Pompeian coin. The displayed victory record was May 41 BCE with 88 territories.
- Run node --test legacy/legacy.test.js for evidence persistence and reward checks.

![Senate victory evidence](images/museum-victory-zh.png)

![Captured standard](images/museum-standard-en.png)
