# War reserves and knowledge purchases

In a grand campaign an AI court facing an enemy with more than 1.5 times its territory keeps 24 gold plus three months of projected losses available before buying knowledge. A court with at least eight material discoveries and no ideas also retains its first-study allowance of 55 if larger. All other AI buyers keep the ordinary 24 or the study allowance. These amounts are tuning choices. Human buyers retain control over their treasury.

The game checks the balance again when a ruler accepts an outstanding offer. The price and the two wallets stay unchanged on rejection. The same rule governs direct sales and the development panel in both views.

In the seed 503 Parthian observer run, Caesar raised funds in month eight and spent 16 on knowledge while losing eight per month. The reserve leaves him with 41 instead of 25. The Adriatic squadron subsequently has five gold and a projected loss of four per month. Staying in reserve at t044 restores a surplus of four. A direct blockade of its port still allows an emergency sortie.

## Reproduction

- Run `node --test test/knowledge-war-budget.test.js` for the offer boundary, human discretion and the month-eight reload through month twelve.
- Run `node tools/knowledge-route-browser-smoke.mjs` for both interfaces and languages at the threshold and one gold below it.
- Repeat [the opening cohort](early-front-cohort.md) with `node tools/early-front-cohort.mjs`.

The 15 openings produced 198 land battles, four naval battles and ten immediate repeat orders. The earlier sample recorded 197, four and ten respectively. The same seven Senate victories, one Caesar victory and seven unresolved wars occurred at the same cutoffs. In the three longer runs (29, 503 and 2027), the Senate won in November 44 BCE, March 48 BCE and March 48 BCE respectively. Naval battle counts were four, zero and zero. The budget changes did not close the observed victory gap.
