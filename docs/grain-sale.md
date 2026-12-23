# Grain reserves and emergency payroll

## What the treasury can do

In the grand campaign, an indebted government at war can sell existing grain from the national stock in the budget panel. Each pair of grain units yields one treasury unit, up to 64 grain per sale. The court retains 45 grain plus six months of projected net food losses. This is a game abstraction of a domestic market. The ratio and cooldown are design choices. The sale leaves trade convoys and the commutation of newly harvested grain unchanged.

Both campaign interfaces show the quote before the player commits. The dated receipt records the quantity and proceeds. It blocks another sale for twelve months. The AI uses the same order once stability falls below 45. A wartime AI at that level of instability also protects its levy and payroll reserve before spending 8 on a two-way technology exchange. Both participants must be able to pay. A saved proposal is checked again when accepted. Player decisions retain the ordinary fee.

## Why the change was needed

In the original seed 49049 campaign the Caesarian squadron lost Cisalpine Gaul, relocated to t003 and lost that harbor too. Its second escape ended at Narbo. Six months of active maintenance cost 10 per turn instead of 2 in reserve. Caesar had ample grain but a treasury of −31 at docking. Even a balanced budget left the debt outstanding and continued to cost army morale and stability.

Moving an annual technology sale earlier lowered the worst debt but still left 21 debt months. An extra emergency technology sale produced 28. Neither prevented the collapse of stability. A blanket wartime restriction on knowledge exchanges also introduced 13 debt months in seed 29, which previously had none. These experiments were discarded.

## Verification

- `node --test test/grain-sale.test.js` covers stock, caps, cooldown, malformed receipts, campaign status, exchange costs and a change of available funds after saving.
- `node tools/grain-sale-browser.mjs` uses the budget controls in both interfaces in English at 1440 pixels and Simplified Chinese at 390 pixels. An imported wartime government with 150 grain and −16 treasury ends with 86 grain and 16 treasury. The atlas save is loaded and the transaction cannot be repeated.
- `node tools/muster-budget-cohort.mjs 120 --long` observes 15 seeded campaigns for ten years each with Parthia inactive. Every sixth month includes a JSON save round trip. Observation continues after the Roman result. The comparison uses the same observer with the engine and development module of 476f46fb. Negative end-of-month balances count as debt. A food shortage is counted when settlement actually triggers the shortage rule.

## Matched results

| Caesarian measure over 1,800 months | 476f46fb | Updated |
| --- | ---: | ---: |
| Negative treasury | 157 | 100 |
| Treasury below 24 | 712 | 665 |
| Food shortages | 25 | 25 |
| Grain sales | 0 | 8 |

| Seed | Sales | Debt months before → after | Minimum treasury | Minimum stability |
| --- | ---: | ---: | ---: | ---: |
| 49049 | 2 | 21 → 5 | −35 → −7 | 0 → 38 |
| 12345 | 4 | 67 → 53 | −75 → −29 | 0 → 0 |
| 402 | 2 | 57 → 30 | −55 → −29 | 0 → 0 |

No shortage occurred in the three campaigns with sales. The other twelve returned identical summary statistics. The Senate won fourteen civil wars and Caesar one in each version. Neither side recorded an embarked army month. The payroll change leaves two stability collapses and a pronounced military imbalance unresolved.
