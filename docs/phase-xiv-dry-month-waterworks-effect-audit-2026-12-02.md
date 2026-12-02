# Phase XIV waterworks effect audit — 2 December 2026

## Finding

The July water-stress rule already reduced one dry-month harvest loss where an irrigation channel, reservoir or dam existed, but the irrigation and reservoir building cards did not disclose it. The rule selected the strongest local work rather than adding their protection. The generic `Food storage` effect also failed to say that a reservoir's +30 raises national capacity.

## Change

The three building definitions now carry their existing dry-month protection strengths: irrigation 3, reservoir 4 and dam 6. `localBuildingEffects` takes the maximum of these values, and the July rule reads that shared result. The arithmetic and save format are unchanged. Bilingual cards now say each work can prevent up to that many food units in a dry month, depending on the site's harvest, and that multiple local works do not stack for protection. Reservoir storage is labeled national food capacity.

These numbers describe simulation rules, not measured ancient yields. The existing Cato, Aptera and Alyzia historical-source caveats remain.

## Controlled outcomes

At the same Italian dry-month site and matched starting state, the baseline lost 8 food from water stress. Irrigation, reservoir and dam prevented 3, 4 and 6 respectively, while adding their separate monthly food of 2, 1 and 3. Irrigation plus reservoir gave 4 protection, not 7; all three gave 6, not 13. The food outcomes matched after save upgrade. A new Egypt campaign could actually construct a reservoir at its mapped river site, could not construct it at a non-river site, and gained 30 national capacity on completion.

## Verification

- The targeted waterworks tests and all 139 development tests passed.
- The complete project test command passed; the effect wiring scan found 61 displayed effect keys with none unreferenced.
- English and Chinese building-reference routes in both the main campaign map and detailed atlas at 1440 and 390 px showed all three protection notes and the national storage label, with no page errors or missing assets.

The game's broad `river` flag does not map every minor channel, well or aquifer. Whether irrigation should require a more detailed local water source is a separate geography and balance decision; this audit does not change construction eligibility.
