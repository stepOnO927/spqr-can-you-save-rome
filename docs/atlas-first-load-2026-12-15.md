# Atlas first-load feedback — 15 December 2026

## Observation

The public independent preview eventually rendered the full atlas, but its first cold visit showed a blank map area while the bundled terrain and map code were still loading. The pre-existing `Loading terrain…` status was hidden by CSS, so the delay looked like a broken map. The rendered page later passed a live English/Chinese army-selection check.

## Change

- A bilingual, readable `Charting the Mediterranean` panel is present in the initial HTML, before the map module starts. It is removed on the map's load event.
- Repeated map-data errors replace the panel with the existing visible status line and a bilingual network explanation.
- The CSS and map-module query versions were advanced so returning browsers receive the new loading behavior.

## Verification

`node tools/atlas-first-load-browser-smoke.mjs` delays the map module by 2.5 seconds and verifies the initial English/Chinese message at a 390-pixel viewport, its removal after the map becomes ready, desktop layout at 1440 pixels, no horizontal overflow, and no page or asset errors. `node --check map-lab/lab.js` and `git diff --check` pass. The phone loading and ready desktop screenshots are in ignored `outputs/atlas-first-load/`.

This improves feedback during cold loading; it does not reduce the underlying terrain download or establish acceptable first-paint time on a slow physical phone. That performance and broad map art acceptance remain open.
