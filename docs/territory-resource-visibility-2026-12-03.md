# Territory resource visibility — 3 December 2026

The prior main campaign inspector showed a grand territory's owner, terrain, supply, loyalty and local politics, but omitted its food and tax inputs. The detailed atlas exposed `r.tax` as a bare “Tax” number and omitted `r.food`. This made the rear tax and grain sites difficult to compare while planning Caesar's war.

Both inspectors now label the owned territory's `r.tax` as **Base tax** and `r.food` as **Base harvest / month**, in English and Simplified Chinese. A hostile territory still shows unknown values. These are the local values used as inputs to the national budget; current tax rate, loyalty, population, buildings, troops and regional consumption change the actual national result. No economy rules or save fields changed.

`node tools/grand-browser-smoke.mjs` passed after adding checks for the two values and enemy secrecy in both languages. Its existing route also covered the main map, detailed atlas, map modes, 390/320-pixel layouts, save and reload. This interface improvement does not establish that Caesar's long-war economy is balanced.
