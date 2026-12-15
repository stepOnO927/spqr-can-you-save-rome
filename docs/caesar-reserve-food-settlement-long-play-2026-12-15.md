# Caesar long-war reserve, food and settlement review — 15 December 2026

## Actual-interface routes

The real Detailed Atlas command interface was driven from the Standard Caesar opening with test seed 8191. Orders used the map, assessment, budget and faction panels; saved state was read only after turns for diagnostics. The original visible-front route ended in defeat at month 46. Three further routes used the same seed and visible-front policy:

| Route | Orders added | Month-7 cash / food / stability | Month-13 cash / food / stability | End |
| --- | --- | --- | --- | --- |
| Reserve | Lay up the idle Adriatic war fleet | 46 / 10 / 58 | -2 / -22 / 46 | Defeat, month 53 |
| Reserve + food + fiscal | Reserve, water research, three irrigation works, temporary high tax and emergency fiscal actions | 2 / 14 / 53 | 29 / 29 / 39 | Defeat, month 60 |
| Same, attempt settlement | As above; propose only when the faction panel's public terms are met | 2 / 14 / 53 | 29 / 29 / 39 | Defeat, month 60; no eligible proposal |

The first route confirmed the 10→2¤ war-fleet reserve upkeep in actual play. The second improved food at month 13 but paid for construction and maintained two large armies. Its projected month-13 cashflow was -9¤/month: 10.7 tax and 4 building income against 14.1 army upkeep, 2 naval upkeep and 8 building upkeep. By month 19, cash was -58, food 13 and stability 21. Raising tax temporarily and using the aerarium did not make that expense pattern sustainable. The first two routes' later battles, rebellions and recruitment diverged; the seven- and fourteen-month differences from the original are not causal estimates for any single order.

The settlement route used the public faction-panel advice before every possible proposal. A shorter 18-month replay logged the exact public terms after turns. At month 13, Caesar held Roma and had 41 legitimacy, 39 stability and 29¤, but the Senate held 67 of its opening 73 territories: six losses against the nine required. At month 19, the Senate held 66 (seven losses), while Caesar had 21 stability and -58¤. Thus there was no eligible public settlement window in this route. The rival's actual field strength was never used to decide whether to offer peace. The game's political and military settlement rules were left unchanged.

All three full routes ended through a formal defeat result and after-action debrief. The 18-month diagnostic replay formally retired and produced its debrief. Browser page errors and missing same-origin assets were zero in each run. The untracked run summaries are in `outputs/caesar-active-browser-reserve-adriatic-dec15/`, `outputs/caesar-active-browser-reserve-food-fiscal-dec15/`, `outputs/caesar-active-browser-reserve-food-fiscal-settlement-dec15/` and `outputs/caesar-active-browser-settlement-public-terms-dec15/`.

## Decision and remaining work

The budget, reserve order and public settlement advice behaved consistently with the actual simulation; this review did not justify a balance-rule change or a settlement shortcut. The reusable play harness now records own legitimacy and public settlement terms at six-month checkpoints, making future route comparisons explainable without revealing the rival's private troops to the player policy.

An active Caesar campaign needs a viable comparison that addresses army and construction upkeep, protects stability, and recovers a stranded fleet after harbor loss. More seeds and deliberate player orders are needed before changing Standard difficulty. The broader backlog remains open: full map art/geography, deeper naval AI and counterplay, Legacy city pacing, historical source review, long-run balance and bilingual human acceptance.
