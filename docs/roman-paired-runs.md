# Roman campaigns with paired openings

Standard grand campaigns used random seeds 17, 401 and 2027. These are automated orders on the same historical start, with different random draws. No player cash, troop strength, AI knowledge or victory conditions were overridden. The [ledger](roman-paired-runs.jsonl) includes 24 starts, 2,065 observed months and 288 reloads. Six supplementary fleet comparisons are listed separately. Month 120 is the observation limit. A civil victory can precede a later collapse. Holding Rome alone does not end the war.

## Results in seed order

| Orders | Caesar | Senate |
| --- | --- | --- |
| Attack a legal adjacent enemy and attempt a levy twice a year | Defeats at 86, 61, 67 | Military wins at 14, 14, 18. All reached 120 |
| Hold positions without recruiting | Defeats at 28, 22, 22 | All reached 120, all lost Rome, no decision |
| Attempt one levy per year, no other orders | Defeats at 19, 21, 33 | All reached 120, all held Rome, no decision |
| Reserve fleet, raise taxes, reinforce for two turns, march on Rome or Cisalpine Gaul and seek terms | Settlements at 14 and 14 with 247 cash at 120. Defeat at 26 | Settlements at 6, 6, 6. All reached 120 with 1,087–1,115 cash |

The last strategy uses each faction's actual commanders and legal orders. Caesar can take the public reserve after occupying Rome. The Senate has three starting armies and paid for six reinforcement orders compared with Caesar's four. The other three strategies intentionally do not adapt to income or the strategic situation.

**Balance finding.** The Senate was more forgiving in this sample. Its static defense retained 44–53 territories and amassed 2,619–2,787 cash despite losing Rome. Caesar's repetitive offensive hit the debt floor on all three seeds. No direct change was made to taxes, starting forces or victory thresholds. The two passive orders never try to retake territory and provide little evidence for a specific change in combat odds. The 14 full runs include six undecided wars. These are not estimated human win rates.

As a separate control, laying up the Caesarian fleet before the same hold orders produced the same three defeat dates, despite 40 more cash in each. With annual levies it changed defeat dates to 22, 22 and 29 and eliminated debt months. The extra money did not solve the exposed front.

## Corrected bill

The simulation advanced the calendar before calculating the bill and dropped the last discounted month. In matched tests one month before expiry, the Caesar forecast was −6 cash and +7 food but the game applied −13 and −1. The Senate forecast was +25 and +43 but the game applied +18 and +26. The monthly bill now checks the opening date for the recovery window while using current troop counts, territory and wars. The following forecast returns to full rates. [Tests](../test/peace-expenses.test.js) cover both sides, save reload and the BCE/CE boundary. On seed 17 the Senate attack ended at 205 cash instead of 198.

## Repeat

- Run `node tools/phase-xii-campaign-audit.mjs 17 --paired --ten-year` and repeat for 401 and 2027. Six-month reloads compare the calendar, resources, holdings, armies and termination status.
- Run `node tools/caesar-opening-balance.mjs --paired` for the six key-city campaigns with annual reloads. The ledger includes checkpoint rows followed by the summary of each campaign.
- Set SPQR_RALLY_RESERVE=1 and run `node tools/phase-xii-campaign-audit.mjs 17 defensive --ten-year`, then substitute low-recruitment and repeat for the other seeds.
