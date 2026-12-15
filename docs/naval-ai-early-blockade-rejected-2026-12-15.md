# Early AI blockade priority trial — rejected, 15 December 2026

The ordinary-resource fifteen-seed Roman AI observer has no warship battle in 120 months. A new opening trace explains the decision: Senate starts with 135 treasury and +18 projected monthly cashflow, next to Caesar's Cisalpine harbor, but initially patrols the known Adriatic pirate threat. It first blockades around month 15 in seed 29. Caesar starts with 180 treasury and −13 projected cashflow, then spends on the land war and puts its fleet in reserve. By the time the Senate blockades, Caesar has about 34 treasury, below the existing sustained-mobilization gate. This is a strategy and budget interaction, not a broken combat resolver; active Senate player blockades already cause real Roman fleet battles.

A reversible local trial moved an affordable adjacent-enemy-port blockade ahead of pirate patrol. Its first form wrongly displaced dated fleet pursuit and a recent merchant raid; four focused naval rules failed. A refined form allowed the early blockade only with no fresh hostile-fleet report and no viable raid. That form preserved those behaviors but intentionally changed one opening-patrol expectation. It was **not shipped**.

| 15 seeded, 120-month AI futures | Current rules | Refined trial |
| --- | ---: | ---: |
| Naval battles | 0 | 32 |
| Battles between the two Roman warship squadrons | 0 | 20 |
| Roman wars lasting past month 22 | 1 | 11 |
| Outcomes by month 120 | Caesar 15, Senate 0, open 0 | Caesar 4, Senate 8, open 3 |

More naval combat and varied observer outcomes were not sufficient acceptance evidence. The same automated Caesar player policy, using only its visible campaign information, lost seed 503 in May 48 BCE under the trial versus December 47 BCE under current rules, nineteen months earlier. Seed 91 lost in both, three months later in the trial. The Senate's earlier naval action also consumes the shared campaign random stream, so later land-battle differences cannot be attributed solely to blockade effects. An apparent improvement in AI-versus-AI win diversity may therefore conceal a much harsher player opening.

The production naval decision order remains unchanged. `tools/naval-ai-opening-trace.mjs` records public reports, fleet state, budget and battle counts to reproduce the opening. Further work should test a varied naval strategy with explicit player counterplay and paired active Caesar/Senate browser routes; any accepted change must preserve dated-pursuit and merchant-raid priorities, pirate response, fog of war and fiscal risk. This trial does not close the naval AI or long-war balance work.
