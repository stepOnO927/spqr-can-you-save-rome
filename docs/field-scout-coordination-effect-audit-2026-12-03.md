# Field Scout Coordination effect audit — 3 December 2026

The Phase XIV card formerly said only “Scout detection chance +12%.” The actual `scoutReliability` rule also affects probes and reduces strength-estimate spread and misinformation probability. The card now states those effects in English and Simplified Chinese, expresses the detection increase as percentage points, identifies the combined policy ceiling of 20 percentage points, and warns that reports can still be wrong or missing. No reconnaissance rule or save field changed.

The paid campaign route `node tools/field-scout-coordination-effect-browser-play.mjs` researched and adopted the idea through the main game at 1440 px in English and 390 px in Chinese. Each saved campaign retained the equipped card; the matched national budget charged its 2¤ monthly upkeep. With the paid idea copied into identical tactical openings, 96 fixed seeds per action gave:

| Action | Reports detecting troops, without / with idea | Trained reports still missing troops | Paired estimates with narrower ranges |
| --- | ---: | ---: | ---: |
| Send Scouts | 68 / 78 | 18 | 57 |
| Probe Enemy Positions | 74 / 84 | 12 | 60 |

The browser route logged no page exception or missing local asset. The bilingual development-reference browser route passed at 1440 and 390 px. `node --test test/reconnaissance.test.js` passed 16 tests, including a new paired probe regression and both card languages; the complete `npm test` suite passed 802/802 rules. These paired tactical openings check the effect itself; they do not estimate a human campaign win rate or claim that scouting guarantees success.
