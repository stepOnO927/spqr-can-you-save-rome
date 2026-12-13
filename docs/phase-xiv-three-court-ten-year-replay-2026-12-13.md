# Phase XIV: three-court ten-year paid development replay

Three current-build seed runs (`101`, `503`, `907`) used `SPQR_AUDIT_MONTHS=120 node tools/phase-xiv-active-campaign-audit.mjs`. Each run followed seven player-issued development plans across Egypt, Parthia and Bosporus. Research, construction and adoption paid their normal costs; the simulation advanced 120 months and upgraded its serialized save at months 18 and 60. The script asserts the chosen actions, active effects and finite budget state. All 21 routes passed.

| Plan at month 120 | Seed 101 | Seed 503 | Seed 907 | Monthly treasury balance |
| --- | ---: | ---: | ---: | ---: |
| Egypt, ideas before productive workshop | −85¤ | −69¤ | −82¤ | −1¤ |
| Egypt, workshop before two ideas | 258¤ | 288¤ | 274¤ | +2¤ |
| Parthia, arrow trains before workshop | −99¤ | −99¤ | −99¤ | −1¤ |
| Parthia, same opening then withdraw arrow trains | 217¤ | 217¤ | 217¤ | +2¤ |
| Parthia, workshop before arrow trains | 16¤ | 16¤ | 16¤ | 0¤ |
| Bosporus, grain stewardship before workshop | −83¤ | −83¤ | −83¤ | −1¤ |
| Bosporus, workshop before grain stewardship | 14¤ | 14¤ | 14¤ | 0¤ |

These are **not** equal-benefit policy comparisons. The plans differ in construction and timing, and the scripted runs do not issue human-style military or diplomatic orders. The matched Parthian withdrawal shares the first three decisions and month-12 checkpoint with the policy-first route, then demonstrates that retiring a costly idea ends its upkeep without deleting the learned technology. Egypt's policy-first script completed two irrigations but never funded its intended workshop; this is a real affordability outcome, not a completed equal-build comparison. Bosporan food remained at its 125-unit cap in every route, so its grain policy produced no stored-food benefit in these peacetime states.

The current development UI already forecasts post-transition monthly treasury, deficit runway and food-cap overflow in both languages. These runs establish that the forecast describes a meaningful choice; they do not justify removing upkeep or guaranteeing solvency. Next balance work needs active wars, player decisions on taxes and spending, more courts, and direct browser observations of the ten-year warning and later outcomes. The replay output is saved locally under `outputs/phase-xiv-active-*-120.jsonl` and is reproducible with the command above.
