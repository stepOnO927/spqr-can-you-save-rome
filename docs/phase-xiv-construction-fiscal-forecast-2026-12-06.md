# Phase XIV construction budget decisions — 6 December 2026

The original Phase XIV request requires meaningful research, construction and policy costs with a usable two-branch tree. A building row previously showed its price, upkeep and any gross treasury income, while the province panel showed only the **current** national monthly balance. A player choosing several works could not read the resulting national budget before paying. The existing idea adoption panel already offers a simulation-based post-transition budget comparison.

I ran `tools/phase-xiv-active-campaign-audit.mjs` for 120 months with seeds 101, 503 and 2027, across its seven paid player-decision plans. These paths do not include player military or diplomatic orders; they establish the development economy under the stated choices, not a general ten-year campaign balance or an optimal strategy.

| Court and plan | Month 120 treasury, seeds 101 / 503 / 2027 | Monthly balance | Interpretation |
| --- | ---: | ---: | --- |
| Egypt: two irrigation works, Egyptian decrees and accommodation | −66 / −85 / −100¤ | −1¤ | Surplus food accumulated while recurring spending exhausted the treasury and drove stability to zero. |
| Egypt: workshop before the same two ideas | 268 / 277 / 233¤ | +2¤ | A paid productive work funded those two policies. This is a different building plan, not an isolated irrigation return. |
| Parthia: road and arrow trains | −99 / −99 / −99¤ | −1¤ | The military doctrine's upkeep was unsustainable on this small peacetime budget. |
| Parthia: workshop before arrow trains | 16 / 16 / 16¤ | 0¤ | The doctrine remained active without debt. |
| Parthia: same opening, then repeal the doctrine at month 12 | 217 / 217 / 217¤ | +2¤ | The paid emergency choice to withdraw also recovered solvency. |
| Bosporus: road and grain stewardship | −83 / −83 / −83¤ | −1¤ | More food alone did not pay the policy expense. |
| Bosporus: workshop before grain stewardship | 14 / 14 / 14¤ | 0¤ | The grain policy stayed active without debt. |

The results support leaving the economic tradeoffs intact for now. The interface now calculates each *currently buildable* project's national monthly treasury balance from the same `nationalBudget` rule as the monthly simulation, temporarily modeling the completed building without committing it. It shows current → prospective balance, and if that is negative, an approximate months-to-zero figure after the actual construction fee. The copy explicitly says the building takes time and future war, tax, trade or other projects can change the estimate. No construction rule, cost, save shape or AI policy was changed.

Checks:

- A targeted Egypt scenario with one completed irrigation and 30¤ displays `0 → −1¤` and about eight months after a second 22¤ project. The English and Chinese forecasts leave the state unchanged until purchase.
- `node tools/construction-fiscal-browser-smoke.mjs`: actual map UI on 1440, 390 and 320 px, bilingual forecast, click to spend 22¤, project queued, manual save and restore, no page or local-asset errors.
- `node tools/building-catalog-paid-sweep.mjs`: all 33 building types paid, queued, completed, restored and compared to budget rules.
- `node --test test/development.test.js test/development-construction-forecast.test.js test/budget-food-forecast.test.js`: 157/157 pass. `node tools/development-reference-browser-smoke.mjs`: bilingual 1440/390 px pass.

Still open: active war and diplomacy decisions alongside development, multiple policy combinations, smaller courts' full recovery routes, long postwar investment, the complete source/art audit and player acceptance of the tree interface.
