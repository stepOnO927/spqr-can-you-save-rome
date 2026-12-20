# Monthly arrears and damaged units

## Reproduction and repair

In a peaceful Standard Caesar opening with 3¤, land settlement spent the last 3¤ and the navy then spent 10¤. The army stayed at 65 morale despite closing at −10¤. The monthly arrears check now follows the naval phase and precedes operational supply and land battles. It applies one national stability penalty of 3 and one army morale penalty of up to 4. Fleet and officer penalties still depend on their respective payment events. A 13¤ opening closes at zero with no penalty. At −100¤ the same army loses four points once.

A second error let penalties increase morale. A transport survivor at 10 could reach 20 by missing pay, probing or losing a battle. A fleet at 5 could reach 10 through arrears or reserve orders. Penalty floors now stop losses without raising a lower value. A strategic retreat reports the actual morale spent. Training, victories and other positive recovery remain available.

## Checks

- All four pre-fix regression cases in test/arrears-morale.test.js failed on the old rules and passed after the change. The full Node suite passed 942 tests.
- tools/army-morale-browser-smoke.mjs loaded a legacy over-cap save, then separately loaded a 10-morale indebted army, advanced January to February and saved again. English desktop and Simplified Chinese mobile both preserved 10 morale at −100¤. No missing local resources or page errors were observed.
- Repeated the [estate mobilization stress test](estate-mobility-audit.md) with the same three seeds and four policy plans. Twelve runs covered 1,440 months with JSON save checks every 24 months. Ten runs changed intermediate stability or troop counts. All twelve still ended at −100¤ and zero stability. This fixes penalty timing and direction. It leaves the debt floor, ability to sustain armies through prolonged insolvency and campaign end conditions for further balance review.
