# Phase XIV research tree on phones — 5 December 2026

At 320–390 px the old research panel exposed one large 230 px column and a slice of the next stage. Reading prerequisite chains required horizontal and vertical scrolling at the same time. The actual English phone capture showed most of its first screen occupied by instructions and a single card; the detailed atlas had the same layout.

The phone view now stacks stages vertically inside each material family or non-material category. Every research node starts as a compact, illustrated summary with its bilingual title, current research cost or status and prerequisite names. Tapping it reveals the existing historical context, live effects, dated or attributed source, research button and any unlocked construction. The stage arrows move vertically; prerequisite links open and focus the required node, including across families. The desktop keeps its connected horizontal diagram, link highlighting and zoom. This is a presentation change: research, adoption, costs, saves and combat rules are unchanged.

Checks:

- `tools/development-tree-review.mjs` passed at 1440, 390 and 320 px. It checked 34 distinct material nodes, 50 distinct non-material nodes, stage navigation, prerequisite jumps, node expansion and source visibility. A locked successor is labeled as currently unavailable.
- `tools/atlas-development-tree-review.mjs` passed at 1440, 390 and 320 px. At 320 px its selected source card stayed inside the tree and below the sticky navigation; Chinese and English card text contrast measured 9.18:1 and status text 6.52:1.
- `tools/phase-xiv-research-turn-smoke.mjs` used actual interface clicks to research Legion Field Training over three months and adopt it over two more in Chinese at 390 px, English at 320 px and English desktop. No page errors occurred.
- The 148 focused development rules and the full `tools/grand-browser-smoke.mjs` campaign/atlas/Legacy route passed.

The original Phase XIV visual requirement still needs a card-by-card review of all 84 illustration concepts and historical citations. The broader 36+ month multi-civilization acceptance playthrough remains open.
