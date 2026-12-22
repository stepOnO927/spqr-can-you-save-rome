# Defending Arbela

Two Parthian campaigns with no opening orders reached war with the Senate in months 119 (seed 503) and 191 (101). Both had four territories and 4,200 men in Seleucia. The only directly exposed land border was Arbela, a two-month march away. These starts come from 0b2e2d1b, before changing the AI preparation clock. They do not imply new campaigns always reach the same war.

## Matched decisions before local reserves

Use Node 24 with repository history. Run `node tools/eastern-defense.mjs --prepare` to play up to the declaration with the original engine. Run with `--before` for the original engine. The first comparison below was made at 16bd46b9. Use `--reserve` for the current policy. Saves pass through migration every 24 months. Output under outputs/east-*.json includes orders, battles, and monthly observations. Opponent positions are logged only for diagnosis.

* Idle gives no orders.
* Hold marches the army to Arbela and holds upon arrival.
* Scout also checks both approaches, renewing reports after six months while affordable. The court requests a paid reinforcement when a recent upper estimate reaches 65% of friendly strength and its budget permits. These are player policies for the trial.

| Seed | Orders | Sites at 240 | Men | Treasury | Food | Battles | Scouts | Reinforcements |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 503 | Idle | 1 | 2,481 | 356 | −21 | 1 | 0 | 0 |
| 503 | Hold | 4 | 3,702 | 628 | 125 | 1 | 0 | 0 |
| 503 | Scout | 4 | 7,200 | 27 | 37 | 0 | 39 | 1 |
| 101 | Idle | 1 | 3,681 | 506 | 99 | 1 | 0 | 0 |
| 101 | Hold | 4 | 2,982 | 573 | 125 | 3 | 0 | 0 |
| 101 | Scout | 4 | 6,702 | 398 | 99 | 1 | 16 | 1 |

Both wars remained active to month 240. The six recorded traces matched across engine versions. These battles did not isolate the AI preparation bug. Scouting and reinforcements used the same campaign random stream as other actions, so differences in combat frequency do not prove deterrence. The 503 scout policy left little cash. It is worth testing a less frequent screening policy and whether the Senate can concentrate forces to challenge the defended crossing.

## Position checks

The AI previously granted preparation when ordering a hold and again in monthly operations. Now monthly settlement alone grants one step, up to three. Each step adds 6% to that formation's defense in a stationary battle. Defeated defenders lose the stance and the bonus when routed. The defender's bilingual review keeps the actual bonuses at contact, even after retreat. Earlier reports lacking that field remain readable.

Run `node --test test/hold-position.test.js` for the clock, mixed formations, retreat, disclosure and load checks. Run `node tools/hold-browser.mjs` for the English desktop and Chinese mobile interfaces. A controlled Roman engagement begins with two months of preparation. A third month brings the bonus to 18%. The defenders retreat to Arretium with zero preparation and the battle review still displays 18% after loading.

## Local reserves and road warnings

The earlier 503 scouting trial left a Senate army of 3,000 at Antioch against 7,200 at Arbela. Troops far away counted toward the national goal and one army already covered the eastern front. The court kept scouting but never assembled enough strength.

On the four-month review an AI court may now pay for one local reinforcement after its ordinary musters. It needs at least 150 cash, 40 food and 6,000 manpower, with monthly balances of at least six cash and three food. It considers a land approach with a fresh, undisputed, positive range observed at most three months ago. It compares the midpoint to the local formation and the largest eligible supporting formation able to arrive in the same month. A bridge can change that timing. The order costs 24 cash, six food, 3,000 manpower and three local loyalty. The army receives the levy on the next settlement under the ordinary reinforcement rules.

Scouts now also check whether a hostile land column is traveling from the observed site to their own starting point when they leave. On a successful sighting the return report names the road destination. It provides neither strength nor arrival time. The stationary estimate is separate. A sighting can be missed. The saved order retains the observation even if the column subsequently moves. The campaign log, intelligence panel and pre-battle review describe the warning in both languages.

Run `node tools/eastern-defense.mjs --reserve` after preparing the declarations. The scout policy can now also request reinforcement on a recent road warning under its existing resource limits. No order reads the opponent's actual soldiers. Trials end at month 240 or loss of all Parthian sites. The figures for early losses are balances on the last observed turn.

| Seed | Orders | Last month | Sites | Cash | Food | Battles | Parthian reinforcement orders |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 503 | Idle | 179 | 0 | 356 | 81 | 2 | 0 |
| 503 | Hold | 151 | 0 | 362 | 122 | 2 | 0 |
| 503 | Scout | 220 | 0 | 59 | 2 | 12 | 4 |
| 101 | Idle | 240 | 1 | 506 | 99 | 1 | 0 |
| 101 | Hold | 214 | 0 | 488 | 122 | 2 | 0 |
| 101 | Scout | 240 | 4 | 321 | 71 | 5 | 3 |

In the intermediate trial with local reserves alone, the two scouting policies lost their last territories at months 144 and 214. After adding road warnings the first alerts arrived in months 129 and 207. Paid levies arrived before combat in months 133 and 208. Holding without scouting lost sooner than giving no orders in both revised trials. These outcomes depend on timing, reports and subsequent spending. Neither campaign proves general faction balance.

Run `node --test test/front-reserve.test.mjs` and `node tools/hold-browser.mjs`. The browser imports a marching column, pays for scouts, saves and loads before and after the report, checks its original date, then inspects the warning in the command and attack panels.

A fresh 503 campaign with idle Parthia (SPQR_MONTHS=240, SPQR_SEEDS=503, tools/construction-gap.mjs) produced no Senate war against Parthia. The Senate was fighting Egypt at month 240. Caesar and the Senate each had 26 projected monthly net but 169 and 1,892 cash respectively. Their territorial counts were 23 and 67. The matched declaration saves are needed to isolate the eastern response.
