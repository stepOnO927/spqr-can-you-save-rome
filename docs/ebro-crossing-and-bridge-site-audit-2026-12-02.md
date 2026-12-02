# Ebro crossing and bridge-site audit — 2 December 2026

## Evidence and scope

[Polybius, *Histories* 3.97.6](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/3%2A.html) describes a Roman approach to Saguntum after a crossing of the Ebro. This is an earlier campaign, not proof of a specific bridge in Caesar's 49 BCE war. The bundled modern river lines and the game's Tarraco–Saguntum operational corridor intersect the Ebro near 0.612° E, 40.727° N. The link is approximate; it does not assert an excavated road or bridge alignment.

The diagnostic `tools/river-link-audit.mjs` found eight previously marked river links. It also found 61 unmarked straight operational links intersecting bundled modern river lines, including canals and links that may bend around a river in reality. These are **candidates for review**, not 61 validated ancient crossings. The previous endpoint-tag heuristic remains in place for other links. The clearly supported Ebro corridor is the only new crossing in this pass.

## Game rule and interface

Tarraco–Saguntum now carries a named Ebro crossing. Because both city centers lack a `river` tag, the old site check would have blocked bridge construction at either end. Bridge construction now accepts a mapped adjacent river crossing while other water buildings keep their local water requirement. The bridge still costs 25¤ and three stone plus two timber, takes four months, incurs upkeep and removes no more than one month of the existing river delay. The reference card explicitly says “riverside or beside a mapped crossing” in both languages. The grand route preview names the Ebro or 埃布罗河.

In a Standard Senate game, the direct route took three months without a bridge because the destination is hilly and the river adds one month. After a paid bridge at Tarraco completed over four real monthly turns, the same route took two months. The built bridge and shorter route survived save upgrade, and an army saved mid-march still arrived after the two-month order. A non-crossing site at Osca remained ineligible. The focused development suite passed 141/141, and the complete suite passed 793/793. The local atlas browser covered both bridge states for Ebro and Sicoris at desktop and 390-pixel mobile widths, in English and Simplified Chinese; the bridge card was checked in both languages at both widths, with no page errors or missing assets.

## Remaining geography work

Review the other endpoint-tag links and candidate river intersections against historically plausible corridors before changing their rules. Modern river lines, especially delta branches and canals, do not certify ancient crossings. Whole-basin art, river rendering and prolonged campaign balance remain open.
