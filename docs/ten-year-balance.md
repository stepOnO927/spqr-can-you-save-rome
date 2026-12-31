# Standard balance replay after the AI research correction

The [108 campaign records](ten-year-balance.csv) compare 099790c2 with the opening economy in 99e75c1a. Both include the corrected AI research priorities. Set SPQR_POLICY_MONTHS=120 and SPQR_POLICY_SEEDS=101,503 and run `node tools/phase-xiv-opposed-policy-campaigns.mjs --all-courts --skip-blocked` in each revision. The three development plans use paid orders, the same reserve of 35 and no military commands. See [method](court-policy-runs.md). Every twelfth turn reloads a JSON save. A terminal result stops the clock. An open run reached the horizon without formal retirement.

| Metric | AI fix alone | Revised finances |
| --- | ---: | ---: |
| Starts | 54 | 54 |
| Observed months | 5,706 | 5,727 |
| Annual reload checks | 468 | 474 |
| Reached 120 months | 45 | 45 |
| Campaigns with debt | 10 | 4 |
| Months below zero treasury | 584 | 43 |
| Months below zero in six smaller kingdoms excluding Egypt | 558 | 14 |
| Months with depleted national food | 0 | 0 |

Numidia, Mauretania and Armenia each previously spent 72 months in debt in both military-policy openings. All six finished with 38 in cash, a balanced monthly budget and no debt. Bosporus spent no months in debt on this path, down from 57 per seed. Its civic runs maintained three policies and each ended seven in debt with net −1. Egypt seed 503 lost all its land in all three revised runs, two with debt (13 and 16 months). Parthia had lost all land in the corresponding baseline. The comparison includes changes in decisions and war outcomes, so it cannot isolate tax effects from every subsequent AI choice. These are two paired seeds, not a population win rate.

## What changed

Home dues follow control of the original site. A court loses them on occupation. Egypt receives 1, Numidia, Mauretania and Armenia 3, Parthia 2 as before, Galatia and Bosporus 4. These rates apply to both human and computer commands on the grand map and to subsequent turns of loaded games. The opening monthly balance is +2, enough for legion training. The [opening tests](../test/opening-finances.test.js) check that raising a further 3,000 still creates a deficit. No debt is erased.

A new player-led Caesarian command starts with 252 instead of 180. The extra 72 is three levy costs. Starting pay and fleet expenses still produce a monthly deficit of 13. The AI already places the squadron in reserve when appropriate and retains 180. Raising its starting cash made it skip that saving and changed the coastal defense orders. A recurring Gallic income trial also disrupted the wartime payroll and fleet scenarios. Neither experiment shipped. No army strength, victory condition or existing cash balance was changed.

## Caesar with military orders

For each seed run `node tools/phase-xii-campaign-audit.mjs 101 defensive` and substitute the strategies below and seed 503. Figures are actual observed months, before to after. A 36 is still in play. All earlier ends were defeats.

| Strategy | 101 | 503 |
| --- | --- | --- |
| defensive | 24 to 25 | 24 to 25 |
| forward-defense | 34 to 31 | 29 to 33 |
| aggressive | 33 to 36 | 36 to 36 |
| reinforced-italy | 36 to 36 | 36 to 36 |

The extra cash buys time to respond. It also lets automation spend more on troops. On 101 forward defense paid for three reinforcements and ended earlier. Both aggressive runs reached −100 cash. With no army orders the six openings lasted 14–15 months instead of 10. There is no scripted safety period.

Adding `--ten-year` to the same command, no-levies fell in months 25 and 39. Reinforced-italy fell in months 45 and 55. On the same seeds the default two-front script lost in months 70 and 19 and the western adaptive script lost in months 51 and 45.

An adaptive Italian push with cash priority, fiscal measures and a Roman garrison lost in months 42, 33 and 30 on 101, 503 and 91. Fast support into Italy in caesar-long-play lost in months 22 and 23. A second front, follow-through, war tax, treasury seizure and settlement attempts lasted 49 and 27 months.

The [paired opening](../tools/caesar-opening-balance.mjs) put the fleet in reserve, used high tax and paid for four reinforcements over two turns. XIII drove for Rome while the other legion attacked accessible Senate territory. The commander attempted a settlement once in Rome. The same orders on the baseline lost the civil war in months 49 and 34. On the revised build both secured a Caesarian settlement after 14 elapsed turns. Continuing to govern with that army was costly. Even with two and three emergency releases, both runs ended in defeat in month 53 with −100 cash and negative food. Securing the settlement did not mean surviving ten years. Neither case used a forced win, free troops or private enemy counts.

## Test conditions

For the former thin-budget cases, the tests apply additional payroll to restore the original margin while preserving upkeep and deficit assertions. Changes in other courts' purchases affect the subsequent simulation. The prepared-defense test now explicitly stages Pompey at Mutina before ordering the attack. The settlement test supplies one additional lost province before checking the threshold and consent. These are controlled cases. The campaign ledger uses ordinary starting positions.
