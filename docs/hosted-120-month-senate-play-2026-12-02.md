# Hosted 120-month Senate interface play — 2 December 2026

On the public independent preview, `tools/online-long-play.mjs` started a Standard Senate campaign through the entry screen and played 120 monthly turns through visible game controls. It selected the Italian levy army, inspected the pre-battle estimate, sent scouts, waited for a dated report, and committed an attack. The displayed report said the enemy estimate was unknown, the scout confidence was rumor, and the strategic risk was high uncertainty. This is one scripted opening followed mostly by waiting, so it does not measure a human player's long-run win rate or AI economic balance.

The route switched English and Chinese and Political and Military map modes, saved repeatedly, and checked that in-progress achievements stayed unrevealed. During the run, Senate territory fell from 69 at month 6 to 59 at month 120, the battle count rose from 3 to 6, and treasury rose from 236¤ to 2,174¤. The last 60 months contained little player spending; that treasury trend is an idle-player observation.

The player then formally ended the campaign. The result produced one archive entry, five revealed achievements and 645 total Laurel Coins from a 150-coin starting profile. Importing the finalized save did not add coins or archive entries. The Legacy museum showed the five earned achievements. The hosted browser logged no JavaScript exceptions or missing assets.

The script was then strengthened to reload the saved campaign every twelve months through month 114, instead of stopping reload checks at month 42. A second hosted 120-month run passed with this longer reload route, formal ending, final-save import and museum check. It again logged no JavaScript exceptions or missing assets.
