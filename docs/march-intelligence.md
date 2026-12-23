# Intelligence at the time of a march order

Previously, a friendly first leg discarded the assessment shown in council. Entering the first hostile leg generated another assessment. A four-month order from Rome to Ravenna was recorded as a one-month decision, and the review could credit the player with information delivered along the way.

Both campaign interfaces and the order now use the same route prefix through the first hostile theater. The snapshot precedes embarkation charges. It travels with the movement until that leg, so a meeting on an earlier friendly road cannot inherit a different destination's briefing. At contact the review can show a separate update from the reports already delivered since departure. It shows the most recently observed of these reports, with delivery date, observation date, confidence and estimate. Reports from the engagement itself are recorded afterward.

The snapshot covers the first hostile theater assessed by the player. On subsequent hostile legs or legacy routes without a stored assessment, the review identifies intelligence from automatic continuation. Earlier save files cannot reconstruct missing orders. Cancelling a march removes the pending briefing.

## Reproduction

- `node --test test/march-intelligence.test.js` checks monthly save round trips, the 1 BCE/1 CE boundary, legacy movements, cancellation and the treasury at embarkation.
- `node tools/conflicted-recon-browser-smoke.mjs --march` imports a controlled Senate position. The two formations and delayed reports are fixtures. Use the Italian levies to march from Rome, save and load in month two, inspect the English review and switch to Chinese at 390 pixels. A March delivery of a January observation is separate from the January order. The July report is unavailable at contact in May. Combat uses the ordinary simulation.
- With `SPQR_RECON_CROSS_ERA=1` and no argument the browser scenario orders a probe and scouts across the calendar boundary and checks conflicting estimates in both languages.
