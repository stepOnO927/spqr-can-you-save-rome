# Grand-campaign missing commander and thirty-year balance

15 December 2026. An existing no-development Senate audit ended seed 503 at **0 stability after 360 months** despite a positive monthly budget and abundant food. Replaying the exact seed showed the cause: Pompey became missing in Praeneste at month 44. His three-month absence counter reached zero, but the recovery search used the 21-theater legacy `ROUTES` graph. Praeneste is `t018` in the 121-territory grand campaign, so a lost origin had no edges in that graph. Pompey remained alive and missing indefinitely. The government's `acting_command` status then charged one stability every quarter until the score reached zero at month 212.

The recovery search now uses `GRAND_ROUTES` when the campaign uses the grand map. It still waits the recorded three months, requires a friendly destination, leaves captured commanders held and sends no enemy return notice to the player. A prepared old-state save with a zero remaining counter recovers on the next turn. A new regression reproduced the old failure before the fix, then passed after it, including an in-progress save upgrade and enemy-information check. A 390 px actual browser route resumed an old recovery copy, advanced a month, displayed the return in both English and Chinese Chronicle views, refreshed, and retained the returned location. Own-faction returns are dated campaign events with person and location links; the old log message alone was not visible in the Chronicle.

In the exact seed-503, no-player-development replay, Pompey lost contact in month 44 and returned to a friendly territory in month 47. The government resumed normal operation. Month-360 stability is **56**, rather than the former 0. The final code also records exactly one return event. This is a causal correction to this route, not a grant of stability or a change to taxes, food or army strength.

The current three-seed, two-path, 360-month paired development script was rerun with save upgrades every 24 months. The funded path paid for 20 researched ideas, 15 equipped ideas and 10 slot expansions; the baseline issued no development, building or military orders. Both paths declined each civil-settlement offer and retained an active Caesar–Senate war. At month 360:

| Seed | No-development stability / treasury / territories | Funded stability / treasury / territories |
| --- | --- | --- |
| 101 | 56 / 7,358¤ / 35 | 80 / 1,903¤ / 35 |
| 503 | 56 / 8,214¤ / 53 | 80 / 2,633¤ / 53 |
| 2027 | 56 / 7,503¤ / 53 | 80 / 3,290¤ / 53 |

The current paired numbers differ from the 5 December snapshot because the game changed in the meantime. They show that the permanent-missing-leader collapse is gone in these routes, while a largely idle wartime player can still stockpile 7,000–8,000¤. They cannot establish active-war policy value or overall economic balance: neither path orders a field campaign or postwar construction, and all three wars remain unresolved. Follow-up needs player-directed military and development spending, not a blanket income reduction inferred from idle runs.

Verification: `node --test --test-name-pattern='a missing leader in a lost grand-map city' character-system.test.js`, `node tools/grand-missing-leader-browser-smoke.mjs`, the three-seed paired audit, exact-seed final replay and the full `npm test` suite (925 passed). The browser route recorded zero page or local-asset errors.
