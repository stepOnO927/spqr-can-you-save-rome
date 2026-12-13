# Twenty-year Senate policy and reinforcement audit — 13 December 2026

This is a 240-month, Standard difficulty, player-commanded simulation from seed 503. The command script makes paid army, naval, research and construction decisions; the other courts still take their normal monthly AI turns. It upgrades the save six times. The runs use the same cautious dual-front posture, economic investment and naval command. The policy paths differ, so their outcomes are evidence about these particular strategies, not an estimate of every card's value.

| Senate route | Civil-war result | Regions at month 240 | Treasury / food | Stability | Low-loyalty regions | Battles | Scouts / reinforcements / attacks |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| No paid national ideas | Senate military win, 45 BCE / month 8 | 89 | 3,844 / 475 | 54 | 12 | 11 | 126 / 3 / 56 |
| Coercive paid path | Senate military win, 41 BCE / month 5; later rebel war | 66 | 634 / 375 | 56 | 1 | 15 | 265 / 98 / 53 |
| Civic paid path | Senate military win, 44 BCE / month 9 | 92 | 4,547 / 475 | 80 | 0 | 14 | 119 / 3 / 55 |

The coercive path paid 209 treasury for its five national ideas and ended with three approximately 8,700–8,900-man Senate armies in Lutetia facing rebel Durocortorum. Each had 15 morale and 18% local supply while the national food stock was 375. The latest report was five months old and uncertain. The cautious command script repeatedly requested local reinforcements because it would not attack below its morale threshold. A bolder variant still fought a rebel war and ended with 70 regions. An optional retreat variant ended with 66 regions and 99 reinforcements. These are limitations of those command policies and the local-supply situation; the results do not prove the coercive ideas alone caused the rebel war.

The engine's reinforcement rule allows local recruitment in an owned territory even when its land supply corridor is cut. The order spends 24 treasury, 6 national food, 3,000 manpower and one month; it lowers that territory's loyalty by up to 3. It does not restore the army's local supply. A controlled Lutetia state showed the order legally succeeds at 18% supply. Blocking it as an impossible outside convoy would have contradicted the existing recruitment rule, so the game now states the actual local cost and continuing supply risk in the pre-battle screen in English and Chinese. At the loyalty floor the displayed loss is capped to the actual change.

Verification: the isolated order and save upgrade pass `test/reconnaissance.test.js`; the real atlas pre-battle screen, both languages, enabled order, exact deductions, autosave and zero page/asset errors pass `tools/isolated-reinforcement-browser-smoke.mjs`. All 913 rules pass. The debug mode in `tools/senate-adaptive-play.mjs` records the final armies, their supply and the last dated report without changing a run's decisions.

This change makes a costly decision understandable. It does not solve local supply, the cautious script's repeated recruitment, wider national-idea balance, or the full 50-idea active-campaign acceptance test.
