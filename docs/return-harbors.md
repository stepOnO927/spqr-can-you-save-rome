# Return harbors under blockade

A lost return destination used to send the fleet to the nearest port even when another nearby harbor was open and the first was under blockade. Automatic diversion now checks which harbors can accept the ship. A player order for a port still held remains binding. A blockaded player fleet can fight outside the harbor as before. An AI fleet may switch to another open port. With no friendly port the convoy stays offshore.

For automatic AI choices, only hostile reports up to four months old contribute to estimated warship strength. If a reported force exceeds the existing escort threshold, a safer return can use the same number of turns or a longer voyage with supplies through docking. The route evaluates zones still to be sailed. A local berth avoids another crossing. The army's destination and the fleet order change together. Food and troops are landed only upon docking.

## Replays

- `node --test test/return-harbor.test.js` covers lost harbors, the player's blockade order, cargo credited once, stale or neutral reports, hidden enemies, time at sea and extra stores on the longer route.
- `node tools/returning-legion-browser.mjs` imports a controlled Parthian observer save with VIII returning from a disrupted voyage. The original destination has fallen and the Ionian route has a current hostile report. The ship sails via the African and Western zones. Reload and switch language after each leg. All 5,400 men disembark at Narbo. In the same tick a land attack drives VIII inland after 2,381 casualties. No military outcome is assigned in the fixture.
- `node tools/muster-budget-cohort.mjs 120 --long` plus the `--fresh` and `--extra` groups track ordinary starts. A monthly snapshot counts embarked months, so an order and arrival between samples can be missed.

All 42 observer runs matched their earlier recorded metrics. There were 16 Caesarian wins and 295 Caesarian months in debt. The Senate had 18 embarked months and Caesar had none. This change addresses returns. Initial deployment and pickup opportunities remain under investigation.
