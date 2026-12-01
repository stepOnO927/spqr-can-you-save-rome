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
