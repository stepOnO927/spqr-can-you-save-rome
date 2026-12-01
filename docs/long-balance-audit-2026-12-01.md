# Long campaign development audit — 1 December 2026

Scope: three unmodified Parthian-observer grand campaigns (seeds 101, 503 and 2027), 360 monthly turns each, with save reloads every 24 months. The reproducible runner is `tools/development-long-audit.mjs`. It checks eight AI courts and asserts that a foreign court cannot equip Roman senatorial consultation without ever controlling a supportive Roman civic base.

Findings and repairs:

- Knowledge trade previously let non-Roman courts adopt Roman senatorial consultation with no Roman civic constituency. They can still learn it, but adoption now requires an owned, supportive Roman-culture territory. Existing saves retain their learned knowledge.
- Caesar could win the civil war, retain about 44 territories and 14,000 field soldiers, then spend decades at negative treasury and zero stability. The player and AI can now release up to 3,000 levies from an idle army during peace. This lowers actual army upkeep, returns 75% of those men to the levy pool, and leaves a smaller army that must be paid to reinforce. The AI uses the same action when the peacetime budget is negative, with a three-month decision gap and a minimum defensive field strength. It does not recruit merely because peace has left no enemy territories.
- Some courts with many engineering discoveries never researched a national idea: unsolicited AI knowledge sales repeatedly consumed their cash just before the research threshold. AI buyers with at least eight material discoveries and no idea now preserve 55 treasury when accepting such a sale, and a solvent court gives its first idea study one research turn ahead of further optional material leads. Earlier material and food emergencies retain priority.

Caesar at month 360 in the final three-seed run:

| Seed | Treasury | Stability | Material discoveries | Known ideas | Active ideas |
| --- | ---: | ---: | ---: | ---: | ---: |
| 101 | 76 | 100 | 34 | 18 | 5 |
| 503 | 46 | 100 | 20 | 7 | 5 |
| 2027 | 41 | 100 | 10 | 3 | 1 |

These are simulation observations, not a promise of a particular campaign outcome. The long run still exposes an Egyptian bankruptcy in seed 503 at month 360 (−100 treasury, zero stability); that court's war, trade and policy path needs a separate diagnosis. Broader player-directed active-war balance, the full historical catalog review and multi-campaign Legacy pacing also remain open.
