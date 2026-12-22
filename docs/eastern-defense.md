# Defending Arbela

Two Parthian campaigns with no opening orders reached war with the Senate in months 119 (seed 503) and 191 (101). Both had four territories and 4,200 men in Seleucia. The only directly exposed land border was Arbela, a two-month march away. These starts come from 0b2e2d1b, before changing the AI preparation clock. They do not imply new campaigns always reach the same war.

## Matched decisions

Use Node 24 with repository history. Run `node tools/eastern-defense.mjs --prepare` to play up to the declaration with the original engine. Run with `--before` and then without arguments to compare the original and revised engines from each identical saved declaration. Saves pass through migration every 24 months. Output under outputs/east-*.json includes orders, battles, and monthly observations. Opponent positions are logged only for diagnosis.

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
