# Long campaign development audit — 1 December 2026

Scope: three unmodified Parthian-observer grand campaigns (seeds 101, 503 and 2027), 360 monthly turns each, with save reloads every 24 months. The reproducible runner is `tools/development-long-audit.mjs`. It checks eight AI courts and asserts that a foreign court cannot equip Roman senatorial consultation without ever controlling a supportive Roman civic base.

Findings and repairs:

- Knowledge trade previously let non-Roman courts adopt Roman senatorial consultation with no Roman civic constituency. They can still learn it, but adoption now requires an owned, supportive Roman-culture territory. Existing saves retain their learned knowledge.
- Caesar could win the civil war, retain about 44 territories and 14,000 field soldiers, then spend decades at negative treasury and zero stability. The player and AI can now release up to 3,000 levies from an idle army during peace. This lowers actual army upkeep, returns 75% of those men to the levy pool, and leaves a smaller army that must be paid to reinforce. The AI uses the same action when the peacetime budget is negative, with a three-month decision gap and a minimum defensive field strength. It does not recruit merely because peace has left no enemy territories.
- Some courts with many engineering discoveries never researched a national idea: unsolicited AI knowledge sales repeatedly consumed their cash just before the research threshold. AI buyers with at least eight material discoveries and no idea now preserve 55 treasury when accepting such a sale, and a solvent court gives its first idea study one research turn ahead of further optional material leads. Earlier material and food emergencies retain priority.

Caesar at month 360 in the final three-seed run:

| Seed | Treasury | Stability | Material discoveries | Known ideas | Active ideas |
| --- | ---: | ---: | ---: | ---: | ---: |
| 101 | 34 | 100 | 34 | 12 | 5 |
| 503 | 46 | 100 | 21 | 4 | 4 |
| 2027 | 65 | 100 | 34 | 7 | 5 |

The follow-up audit traced the seed-503 Egyptian bankruptcy to optional wartime construction. With 17 holdings and several simultaneous wars, the AI repeatedly built high-upkeep structures in the same theaters; later troop growth pushed its monthly balance below zero. Elective construction now keeps at least a three-treasury monthly wartime margin, favors revenue work or relevant front-line defenses, and permits a cash-rich exception only with a year's deficit runway and the war reserve intact. The original regression requiring a genuinely funded wartime command to invest still passes.

At month 360 after this repair, Egypt held 17 territories with 1,752 treasury, 95 stability and a +8 monthly balance in seed 503; in seed 2027 it held 14 territories with 511 treasury, 100 stability and +6 monthly balance. This prevents the observed bankruptcy but may leave a conquering AI too wealthy after decades. Building volume and late-game economy pacing still need player-directed review.

These are simulation observations, not a promise of a particular campaign outcome. Broader player-directed active-war balance, the full historical catalog review and multi-campaign Legacy pacing remain open.

## Additional 30-year seeds: peaceful construction pacing

Three more Parthian-observer campaigns (seeds 29, 71 and 211) each ran 360 months with a save upgrade every 24 months. The `tools/development-long-audit.mjs` route passed its Roman-civic-base assertion in each seed. At month 360 none of the eight tracked courts had zero stability; Egypt's were 47, 54 and 38, and all tracked treasuries remained nonnegative. This extends the sampled policy-recovery evidence without proving that every court or longer continuation is safe.

The same runs revealed a different pacing concern in the large peaceful Senate. In seeds 29 and 71 it held 57 territories and had 315 buildings and 13,342 or 13,874 treasury at month 360; seed 211 held 59 territories, 311 buildings and 17,010 treasury. A focused seed-29 breakdown (`tools/late-peace-economy-diagnostic.mjs`) showed 57 workshops, 57 roads, 57 milestones and 57 granaries by month 360. Its projected treasury balance moved from +104 at month 240 to −1 at month 360 while food capacity reached 1,892 and treasury remained large. The elective AI construction rule permits a building if the projected balance after it stays positive at the time of purchase; the court then kept buying upkeep-bearing storage as its budget margin shrank. These figures show an aggressive late-peace building pattern and weak cash pressure, not a proven exploit or a reason to change the player's building prices without active play. The next comparison should measure a player-directed postwar Senate route against the same AI and ask whether storage, income and upkeep create meaningful choices.

## Player-directed postwar construction comparison

`tools/postwar-build-choice-audit.mjs` starts all three policies from the same genuinely won but unfinalized Senate save (January 48 BCE, 81 holdings, 103 treasury, 297 food). The script makes only paid legal research, material purchases and construction orders, then advances 360 months, upgrading the save every 24 months. It reads the player's own current treasury, known inventions, materials, site loyalty and projected national budget when selecting an order. It does not inject a victory, treasury, buildings or Legacy rewards.

| Player policy | New buildings | Treasury at month 360 | Projected monthly treasury balance | Food / capacity | Stability |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reserve funds | 0 | 7,217 | +22 | 450 / 450 | 48 |
| Research and build workshops | 20 | 13,641 | +42 | 450 / 450 | 48 |
| Build granaries | 20 | 299 | +2 | 870 / 870 | 48 |

All three policies retained 81 holdings, remained at peace and did not finalize the campaign. Twenty granaries raised capacity by 420 but nearly exhausted cash growth through their upfront prices and continuing upkeep. Workshops increased the budget after their research and building costs. The comparison establishes a real tradeoff in this one peaceful postwar state; it does not prove that granaries are always a poor choice, since these policies never encountered a famine or siege and did not use active diplomacy or warfare.

The construction panel previously hid that tradeoff at the point of ordering: it showed the upfront price but listed recurring upkeep only in the lower encyclopedia, and omitted the current national budget entirely when the balance was positive. The panel now shows treasury, current monthly cash and food balances, food storage capacity, and each building's upkeep and any gross treasury income beside the order. These figures come from the actual current budget and building catalog; the interface states that upkeep starts after completion and that war and income can change the estimate. The real postwar browser route checks the English and Chinese figures against the simulation, then researches, builds, saves, reloads and continues 36 months without a page or asset error.

## Peaceful AI construction correction

The first attempted correction restricted granaries when the court already held more than a year's current food consumption. A same-seed 360-month rerun showed that this was too narrow: the Senate built 57 grain mills instead and still reached 316 buildings, with a −3 monthly treasury balance. A second restriction of surplus-food works left the AI building 47 monuments and 24 naval depots with no matching provincial or fleet need. Those intermediate runs were rejected.

The final candidate rule considers the purpose of a building with negative direct treasury return. Peacetime storage requires insufficient capacity for roughly twelve months of current consumption and a mostly full store. Food-production works require a thin current food margin or low stock. Quarries and mines require scarce material and no already operating example; a shipyard requires the absence of an existing one; a naval depot needs an actual warship at that port. Monuments require a legitimacy problem and a supportive location; civic and research buildings require their corresponding local or national need. Revenue-positive and revenue-neutral buildings remain eligible, and wartime frontline work retains its existing funding and location checks. These gates govern AI orders only; the player may still choose any legal construction.

| Seed | Senate buildings before / after | Treasury after | Monthly balance after | Food / capacity after |
| --- | ---: | ---: | ---: | ---: |
| 29 | 315 / 217 | 22,033 | +94 | 375 / 375 |
| 71 | 315 / 217 | 22,565 | +94 | 375 / 375 |
| 211 | 311 / 235 | 20,623 | +91 | 375 / 375 |

All three Parthian-observer runs completed 360 turns with save upgrades every 24 months. Every tracked court retained positive stability and nonnegative treasury at month 360, and the Roman civic-base adoption assertion passed. A focused Egypt test confirms that an AI with ample storage and food skips gratuitous construction, while the same court builds a granary or grain mill when its troop consumption or harvest actually requires one. The 36-month real postwar browser route still passes after the AI change. The large Senate now accumulates over 20,000 treasury because its income-bearing network has few late-game uses. This is a remaining economic-pacing and challenge issue, not a claim that the thirty-year campaign is balanced.
