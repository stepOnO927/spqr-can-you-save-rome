# Civil settlement windows and saved offers

A Roman AI that just defeated its civil-war rival can now send a mission outside the annual December review when it holds less than 24 treasury or 12 grain. It needs the named objective, the required public territorial losses, 35 legitimacy, 30 stability, the mission fee of 4 and a force at least 1.4 times its own estimate of opposing strength. The private acceptance check still runs after payment. A victorious battle against rebels does not qualify. A December settlement does not also grant a new peacetime diplomatic action during the same review.

The normal three-month mission interval and the 24-month pause after a player's refusal use elapsed campaign months. Existing saves keep their year-times-twelve-plus-month stamps. December 1 BCE has stamp 0 and January 1 CE has stamp 13. They are one month apart. The advice panel and the actual payment use the same calculation.

The player decides whether to accept a proposal. Acceptance transfers only the territory shown in the saved offer. Reordering the map cannot substitute another province. If the promised province has been lost or is no longer adjacent, the proposal lapses. A proposal without a concession transfers no territory. Acceptance concludes peace, applies legitimacy and stability effects and records the defeat. Declining leaves the war active.

## Verification

- `node --test test/settlement-advice.test.js` checks hidden troop counts, timely battle evidence, financial pressure, both era-spanning intervals, saved terms, government relations, acceptance and refusal.
- `node tools/settlement-decline-browser-smoke.mjs` uses an isolated Standard observer campaign with seed 503 and reloads every six months. At month 21 the fixture hands the Senate to the player. The real November battle and AI proposal occur after clicking advance. The first browser checks English and Chinese, refusal and reload. A separate 390-pixel browser imports the pending proposal and accepts it. The saved result must contain a defeat, peace and the named transfer.
- `node tools/muster-budget-cohort.mjs 120 --long` uses fifteen ten-year starts. `node tools/muster-budget-cohort.mjs 120 --fresh` uses fifteen additional starts tracked through settlement.
- `node tools/settlement-route-trace.mjs` replays the thirteen previously winning starting values for up to 24 months and lists changes from Senate to Caesar, excluding the settlement concession.

## Comparison with c1ea451b

The first cohort retained six Caesarian wins, 87 Caesarian debt months, 25 shortages and two stability collapses. Five wins moved from month 23 to 22. The second cohort retained seven Caesarian wins, all moving from month 23 to 22. No winner changed in either cohort.

The date remains concentrated. Twelve of thirteen winning campaigns had the same sequence of Senate-to-Caesar changes through the agreement. In those runs Ariminum changed hands in month 3, Rome in month 8, Osca in month 16, Salduie in month 20 and both Tibur and Bilbilis in month 22. The public territorial requirement was reached that month. Seed 17 followed a different route after Osca and retained enough money and food to wait until December. Future comparisons should examine competing land objectives and the timing of counterattacks before changing diplomatic thresholds.

The first trial let a newly peaceful court begin another December action. Seed 101 recorded 32 months in debt and zero stability. Remembering whether the court had an enemy at the start of the diplomatic phase restored the previous eight months in debt and minimum stability of 22.
