# Extinct rebellion war and long-peace audit — 2 December 2026

## Fault and repair

A provincial uprising adds an active `rebels` war. When the last rebel-held site and live rebel army disappear, the war previously remained in campaign state indefinitely. This made the diplomacy screen report a war with no opponent and made AI planning treat a settled country as at war. Old saves carried the same stale pair through import.

The turn now removes rebel war pairs only when rebels have **neither** a held territory **nor** a living army, before AI orders. Save upgrade performs the same repair. Reports and historical battle evidence remain. A fresh uprising can declare war again, and an active rebellion remains at war. The rule does not end civil wars or wars against foreign powers.

## Paired 240-month observer runs

The previous committed engine was loaded as a temporary sibling module alongside the candidate. All other modules were the same current files. Each Parthia-observer campaign used the same seed in both variants and upgraded a save copy every 24 months. The temporary module was removed after the comparison. These are AI observer paths, not player win rates.

| Seed | Situation | Previous month 120 / 240 | Candidate month 120 / 240 | Month-240 territory, food, stability |
| ---: | --- | --- | --- | --- |
| 29 | Rebels absent by month 120 | 2,243¤ / 12,578¤; phantom rebel war at both dates | 2,196¤ / 12,650¤; no rebel war, later Mauretanian war | 101 / 475 / 100 in both |
| 503 | Real Egyptian war at both dates | 2,059¤ / 4,181¤ | 2,059¤ / 4,181¤ | 50 / 400 / 100 in both |
| 2027 | 22 rebel sites and 24 rebel armies at month 120; none at 240 | 2,801¤ / 12,580¤; phantom rebel war at 240 | 2,801¤ / 12,539¤; active rebel war retained at 120, later Mauretanian war | 101 / 475 / 100 at month 240 in both |

The candidate retained the real war in seed 503 with identical checked economy and territory. In seeds 29 and 2027, the now peaceful AI could use its existing diplomatic rule to declare a new foreign war; that is an observable behavioral consequence, not evidence of a revenue fix. The 12,000¤ late surplus persists. Workshop counts reached 100 in both variants of both seeds at month 240, so the stale rebel flag was **not** the main driver of the Workshop surplus. The broader fiscal design and postwar AI aggression remain open.

## Verification

The focused campaign suite passed 48/48 and the project suite passed 794/794. A real save-import browser route checked extinct and active rebel wars in English and Simplified Chinese at 1440 and 390 pixels, then saved and reloaded each; all four routes had zero page errors and missing assets.
