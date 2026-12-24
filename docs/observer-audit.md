# Campaign duration correction

[Per-run ledger](observer-audit.csv) for the game at fb956c58. Run `node tools/observer-audit.mjs` from the repository root. The raw rows and regenerated ledger go to outputs. To validate existing rows, pass `--input=outputs/observer-audit.jsonl`.

Earlier reports described the requested horizon as elapsed time. After Parthia lost, the engine correctly stopped advancing, but repeated sampling of the final state overstated exposure. This affects historical month counts and rates. The corrected tools count the final month once and check each calendar step. A Roman settlement alone does not end the observer game.

| Sample | Reached 120 | Observed months | Senate | Caesar | Open at cutoff |
| --- | ---: | ---: | ---: | ---: | ---: |
| Land, fresh and extra | 36/42 | 4,897 | 25 | 16 | 1 |
| Naval replay of the first 15 | 13/15 | 1,744 | 8 | 6 | 1 |

These samples overlap. The two reload schedules (6 and 24 months) agree on duration, observer outcome, Roman winner and settlement month for all 15 paired starts. This comparison does not establish identical intermediate states. Negative years are BCE. Blank naval fields were not sampled.

Parthia lost in months 82, 102, 97, 99, 98 and 99 for seeds 503, 4109, 1574821341, 2720145954, 3292808260 and 2326440618 respectively. Seed 29 remained open through 120. Its separate 240-month replay reached December 37 BCE settlement in favor of the Senate and recorded three naval battles in total.

The first 15 naval runs had six battles in four starts. Contact columns count months with hostile reports aged at most four months. Fleet columns count fleet-months. Wartime docked reserve excludes mobilizing ships. The budget screen allows six for refit, 24 for a levy, two months each of reserve and active deficits, plus two food and four months of forecast food deficits. Disputed waters and pirate threat can overlap.

In each of six inactive Caesarian starts, Caesar settled in month 22. Only 21 wartime reserve snapshots occurred, nine of which passed the budget screen. No current hostile report was recorded for Caesar in these starts. This screen cannot prove an actionable mission existed. Compare actual readiness, route and order decisions before changing the AI.
