# National idea save recovery

A damaged import could apply Legion Training three times, raising its recruitment morale bonus from 6 to 18. An expansion pointing at a missing category stopped the next month. Recovery now checks each court before campaign initialization. It keeps five categories, one to three positions per row, and the first compatible occurrence in category and slot order. It preserves valid enacted policies even in legacy records with incomplete research lists. Unknown, misplaced, duplicate and conflicting entries leave empty slots. Stale transitions cannot overwrite the current occupant. Invalid orders are cleared without issuing a refund. Only repairs to the player's own court produce a bilingual log entry.

## Campaign checks

Run `node tools/five-idea-saves.mjs` for two fresh campaigns with monthly export and import. Each paid for research and adoption in all five categories. Research alone left active effects unchanged. A second military idea was required to expand. Both campaigns moved Legion Training to the new second position through repeal and adoption. The tool compares the development record, current treasury and monthly forecast across every reload.

| Court | Five active ideas | Final month | Treasury | Projected monthly net |
| --- | ---: | ---: | ---: | ---: |
| Senate | 24 | 36 | 561 | +19 |
| Egypt | 25 | 38 | 14 | 0 |

The Senate used Public Works and Diplomatic Accommodation. Egypt ran short of expansion funds on the same route. With Tax Farming and Hardline Diplomacy, Egypt expanded and had 4 treasury at repeal in month 30. Emergency repeal cost 5 legitimacy. These runs compare feasible choices in different starts and do not isolate the effect of one policy.

The four-faction stress tool compares every court's policies, paid orders and knowledge after exports at 18, 60 and 120 months. Nine runs reached 120 months. Three unattended Caesar runs ended in defeat in November 48 BCE. Frozen terminal saves do not count as further played months. Seed 101 also compares uninterrupted play. The SPQR_SLOT_REPAIR browser scenario imports a damaged file, manually saves, reloads, advances a month and opens the ideas panel in English desktop and Chinese mobile layouts.
