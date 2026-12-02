# Phase XIV grain-mill effect audit — 2 December 2026

The Grain-Processing Facility advertises +2 food per month, but its actual local output is the lesser of 2 and the territory's current harvest, floored at zero. The national food budget receives only that actual output. Maintenance remains 1¤ per month even when a failed harvest produces no mill food.

| Current local harvest | Mill food added to monthly budget |
| ---: | ---: |
| 0 | 0 |
| 0.75 | 0.75 |
| 1 | 1 |
| 2 | 2 |
| 3 | 2 |

The rule was already implemented and a completed mill survived a save upgrade. The mismatch was in the reference card: it displayed an unconditional “Food / month +2.” Its English and Chinese effects now say “up to +2, limited by local harvest.” A territory with a completed mill also shows its current output and warns that upkeep continues after harvest failure. The UI reads the same output function as the national budget, so the displayed amount follows changing crop yields.

The 138 focused development tests passed. Actual offline browser routes passed the main campaign and detailed atlas at 1440 and 390 pixels, in both English and Simplified Chinese; the atlas route imported a built one-food mill and verified both regional output labels. Both routes had no page exceptions or missing assets. Other Phase XIV building and invention effects still require individual numeric scenarios.
