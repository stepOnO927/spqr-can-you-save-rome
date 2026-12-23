# Wartime sales of knowledge

An AI court can seek one additional buyer in January, April, July or October when it is at war, in debt, running a projected deficit and below 50 stability. The stability threshold is a planning choice. An offer must pay off the arrears and cover the next projected settlement. A successful sale records its year and month on the seller, so reloading and reviewing the same month cannot sell a second item through this rule.

The regular September market and the human player's offer schedule are unchanged. Only AI buyers are considered for emergency sales. The normal civilian route, relations, strategic knowledge, buyer reserves and study time checks apply. The price transfers from the buyer's treasury to the seller's treasury. The recipient waits two months for delivery.

## Tests

- `node --test test/quarterly-sale.test.js test/knowledge-war-budget.test.js` checks payment, the date guard, reserves and player consent.
- `node tools/fiscal-calendar-browser.mjs --sale` imports a Parthian observer save after 26 months of seed 2433814801. Caesar sells shipyard craft to Mauretania in April 47 BCE. The browser saves and reloads in the month of sale, switches language and advances through August. The buyer holds 25 immediately after the transfer and learns the material in June. Caesar's treasury goes from -2 in March to 20, 17, 14, 10 and -2 over the next five months.
- `node tools/muster-budget-cohort.mjs 120 --long` and the same command with `--fresh` cover 30 games with a reload every six months. Use `--extra` in place of `--fresh` for twelve more starts at the midpoints of twelve equal intervals in the 32-bit seed space. Compare with 6ea08df1 using the updated cohort script on both builds.

## Observations

A version allowing any indebted wartime court to sell quarterly raised Caesarian debt from 176 to 212 months and added two stability collapses. It was discarded. The narrower rule reduced this total to 151. There were still 14 Caesarian victories. All winners and 28 complete sets of recorded metrics stayed unchanged.

| Seed | Months in debt before | After | Settlement month before | After |
| --- | ---: | ---: | ---: | ---: |
| 2433814801 | 81 | 58 | 59 | 64 |
| 3865470566 | 55 | 53 | 77 | 77 |

Both still reached zero stability. In the first run an army of over 8,000 was already marching when the second harbor fell. An emergency discharge is unavailable on the march. The trade only provides temporary relief.

## Additional twelve starts

The first quarterly rule tested on these starts left only 2 in the treasury after a sale with 4 due the next month in seed 2684354560. It increased debt from 55 to 94 months. Requiring full coverage restored that run to 55. These starts informed the final rule, so they are regression cases.

Rerunning all twelve starts on both builds gave 145 and 144 total Caesarian debt months respectively. Only seed 1252698794 changed, from 31 to 30. Seeds 536870912, 1252698794 and 2684354560 reached zero stability in both builds. Two Caesarian wins and ten Senate wins were unchanged.
