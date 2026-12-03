# Multi-zone convoy and embarked supply audit — 3 December 2026

This audit exercises a Senate transport from Ostia (`t016`) to enemy-held Africa over the Sicilian and North African sea zones. A controlled strong Caesarian squadron is a stress fixture, not a historical opening force. Each scenario uses six fixed seeds, twelve campaign months and four save upgrades per seed.

| Scenario | Six-seed outcome |
| --- | --- |
| No opposing fleet | All six armies landed in Africa with 5,200 men. |
| Interception in Sicilian waters | All six lost the naval encounter and returned to Ostia with 4,570 men. |
| Interception in North African waters | All six returned across both sea zones to Ostia with 4,570 men. |
| Ostia lost after the distant interception | All six diverted to the friendly North African port `t102`, with 4,570 men. |
| No friendly return port after the distant interception | All six remained aboard until `t029` reopened, took a second actual naval hit, then disembarked there with 3,907 men. No extra land-route loss occurred between the naval reports. |

The last case exposed a rule error before repair: an embarked army still carried its departure port in `army.region`. When that port fell, monthly land-route isolation removed 77 soldiers without a naval battle or national food shortage. `armySupply` now reads the assigned convoy's finite stores while the army is at sea, `encircled` and land-route attrition do not apply to embarked units, and the AI does not send inland supply cargo to their stale land location. Naval battle casualties, national shortages, ship stores and amphibious combat supply remain active. The military map now places the player's army standard in the convoy's actual sea zone and excludes it from land troop-density counters. Army inspection shows the sea location and convoy stores. The prebattle screen distinguishes departure supply from stores that may change at sea; the after-action review attributes poor landing readiness to convoy stores when applicable.

The actual 1440-pixel atlas route ordered the Ostia–Africa attack through the prebattle screen, checked the standard's sea-zone movement, saved in the Sicilian zone, switched to Chinese, loaded, received the dated North African naval report, loaded again and returned to Ostia. It reported one 630-man naval loss, 4,570 survivors, one copy of the battle report, and no page or asset errors. The complete project test suite, 187 naval rules and focused bilingual reconnaissance rules passed after the repair. These controlled passages do not establish long-war naval balance, coastline accuracy or human acceptance of the map art.

Reproduction: `node tools/multizone-convoy-interception-audit.mjs --seeds=6` and rerun with `--intercept`, `--intercept --intercept-zone=african`, `--intercept --intercept-zone=african --lose-return-port`, and `--intercept --intercept-zone=african --wait-for-port`. The actual-interface route is `node tools/multizone-convoy-browser-play.mjs`.
