# The inland approach to Rome

In the grand campaign a Roman field army already holding a base in northern or central Italy can prioritize a land route to hostile Rome. It needs 3,000 troops, morale 50 and supply 0.60. A leg longer than a month requires six food in reserve. The planner compares march times, including crossings, and only issues the first leg. Garrison, rally, withdrawal and recent capture checks still run first.

On the last leg, when an inconclusive scout or probe report is at most a month old and the ordinary estimate would deter an attack, the army may pay for one more observation. Two recent contacts on that front close this option for the three-month lookback. Existing scout and probe rules charge resources, expose patrols to risk and can still yield no estimate. The approach does not inspect hidden defenders.

## Matched observer campaigns

Run `node tools/italian-rally.mjs` at c4e24073 and with the approach. Parthia observes for 60 months with annual JSON reloads. Each row gives the final Caesarian position. The Senate held Rome at month 60 in every trial.

| Seed | Sites before → after | Troops before → after | Treasury before → after | First Caesarian control of Rome after change |
| --- | --- | --- | --- | --- |
| 29 | 11 → 27 | 3,000 → 9,351 | −19 → 35 | Month 25 |
| 503 | 24 → 24 | 2,735 → 2,735 | 52 → 52 | Never |
| 2027 | 24 → 24 | 2,739 → 2,739 | 49 → 49 | Never |
| 211 | 24 → 24 | 2,739 → 2,739 | 49 → 49 | Never |
| 101 | 13 → 13 | 1,759 → 1,759 | 19 → 19 | Never |
| 8191 | 19 → 19 | 6,501 → 6,501 | 11 → 11 | Never |

Seed 29 lost Cisalpine Gaul in month 19 in both runs. The XIII reached Spoletium in month 20. A second probe cost nine soldiers and reported 0–500 defenders. The army entered Rome in month 23 and gained control in month 25. In the other five runs the northern base fell by month 15. This sample leaves early northern defense and long-term faction balance open.

Set both SPQR_RALLY and SPQR_APPROACH to 1 and run `node tools/hold-browser.mjs` with Chrome and Playwright. The English desktop and Chinese phone-width routes reload at months 4, 12 and 21 and distinguish army presence from territorial control. These are automated observer tests.
