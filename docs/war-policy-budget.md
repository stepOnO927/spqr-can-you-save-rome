# Paying for wartime policy adoption

The wartime branch of the AI adoption check accepted every affordable signing fee without checking monthly costs. It now projects the regular national budget with each pending reinforcement added once at 3,000 men. If adoption deepens a deficit, the treasury after the fee must cover twelve months of the projected shortfall and one 24-unit levy. This is a planning threshold. Only actual costs are charged. The rule does not change player orders or remove researched knowledge.

## Reproduction

- Run `node --test test/war-policy-budget.test.js`. With the starting Caesar budget, public works requires 204 treasury. A pending reinforcement moves that boundary to 240. A policy with no added deficit remains available.
- Run `node tools/fiscal-calendar-browser.mjs --policy`. Import Parthia seed 402 after five months, advance five more, reload after the first and change language. The treasury readings are 59, 10, 36, 25 and 14. Public works remains known and inactive.
- Compare `node tools/muster-budget-cohort.mjs 120 --long` against the saved 7e750901 results, then repeat with `--long --fresh` on both builds. The observer reloads every six months.

## Results

Only seed 402 changed among the original fifteen runs. The Senate won in month 56 instead of 47. Caesar spent four months in debt instead of 28 and reached a minimum stability of 43 instead of zero. Total Caesarian debt fell from 51 to 27 months. In month seven the saved adoption cost allowed a new levy at Narbo alongside reinforcements for VIII. This increased the number of months with insufficient projected six-month payroll from 18 to 19 across the cohort.

All fifteen additional seeds retained their previous recorded metrics. They still have 179 Caesarian debt months. Seeds 2433814801 and 3865470566 reached zero stability with 81 and 85 months of debt respectively. The latter also had 18 shortage months. Both adopted or funded military operations before deep debt. Future orders after policy adoption are outside this forecast.
