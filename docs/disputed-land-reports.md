# Planning with contradictory field reports

In a controlled Roman front, two Senate armies had 5,000 men between them. Scouts estimated 500–1,500 defenders and a probe estimated 6,000–12,000. Before the fix, placing the lower report first suppressed reinforcements.

For contested observations from the latest observed month, Roman recruitment at the capital front and ordinary march planning now use the largest reported midpoint. The border safety check uses the highest upper bound. Existing age, supply and budget limits still apply. The field reports and combat rolls are unchanged.

The regression covers both orders, the lower report alone, an older high estimate and a high estimate from another faction. The browser exercise imports a real pair of conflicting reports and checks a battle, bilingual review, mobile layout and reload.

Six 60-month runs of `tools/italian-rally.mjs` reloaded annually. Caesar reached Rome in month 25 in seed 29 only. The Senate held both Rome and Cisalpine Gaul at month 60 in all six runs (29, 503, 2027, 211, 101, 8191). This sample still favors the Senate. It does not isolate the effect of conflicting reports or establish overall balance.

## Overlapping lead report

A wide estimate of 1,000–15,000 can overlap both 1,500–3,500 and 9,500–12,000. Those last two cannot describe the same strength. Independent sources may support part of the lead estimate while the month as a whole remains disputed. The briefing keeps the lead and a conflicting pair within its four slots. The review cites that pair from the original order. Reports from a different theater, faction or observation month and reports still in transit have no vote.

Run node --test test/reconnaissance.test.js for both orderings, a battle, reload and bilingual review. Run node tools/conflicted-recon-browser-smoke.mjs --wide to prepend four broad synthetic estimates to a real scout and probe pair. The regular run uses only the two generated reports. Both routes fight through the atlas controls. No enemy roster is consulted by the disagreement check.

The Phase XI tutorial browser test now uses the bundled map renderer. It checks the complete 121-region save and individual sites inside the live viewport. The map removes markers outside a padded viewport to reduce work.
