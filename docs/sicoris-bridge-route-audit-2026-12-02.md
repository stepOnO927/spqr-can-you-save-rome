# Sicoris bridge route and effect audit — 2 December 2026

## Evidence and limits

[Caesar, *Civil Wars* 1.40–41](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1B%2A.html) describes Sicoris bridges near Ilerda carrying supplies and being broken by floods. The game's Ilerda is at modern Lleida beside the Segre. This supports a river obstacle on approaches from the east; it does **not** establish the exact route of a road or bridge in 49 BCE. The grand map uses modern terrain and approximate operational links.

The bridge invention and building cards already named this example and promised a conditional reduction of up to one month. The route generator previously marked a crossing only if **both** endpoints had `river` tags. Ilerda had the tag; adjacent Tarraco and Emporiae did not. Consequently the historically named bridge had no military effect on either eastern approach. The Emporiae–Ilerda leg is 214 game kilometers and is long enough for the crossing penalty to be visible. The short Tarraco–Ilerda leg remains at the one-month floor with or without a bridge.

## Change and observation

Both eastern Ilerda links are now explicitly marked as operational Sicoris crossings. The existing bridge rule remains the same: a bridge at either endpoint removes the river delay, subject to the one-month travel minimum. The grand-map route preview now identifies river crossings and states this limit in English and Simplified Chinese.

In a controlled Standard Caesar campaign, XIII moved from owned Emporiae to owned Ilerda. With no bridge the direct route took two months; a bridge at Ilerda reduced it to one. The actual `moveArmy` order, monthly arrival and save upgrade preserved the destination. The 140 development tests passed. The local atlas browser exercised both bridge states at 1440 and 390 pixels, switched English and Chinese, confirmed the route preview and placed an order; all four runs had no page errors or missing assets.

## Still open

Other generic river links still use the original endpoint-tag heuristic and need geographic review. This check does not certify the precise 49 BCE Sicoris bridge sites, the whole-basin atlas or overall bridge-building balance.
