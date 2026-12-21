# Control and coast review

The political wash now follows 121 settlement control cells. The land mask keeps the open sea clear. Along shared edges each faction gets a stroke on its own side. Terrain mode removes the wash and retains the strokes. There is no inference from enemy units. Where cell vertices do not match, gaps can remain. These administrative cells are gameplay approximations.

Roma's plate can move west without moving the city. Check the Tiber and the nearby Tibur and Praeneste markers on a phone. Regional relief and the ink coastline should keep land legible at a wider scale.

The [Suez Canal Authority](https://www.suezcanal.gov.eg/English/About/SuezCanal/Pages/CanalHistory.aspx) dates the modern opening to 1869. Filtering river lines alone left a sea passage in the shoreline data. Three narrow cuts now cover that passage and clip its banks. Modern lakes remain geographic references. A pale seam may remain at close zoom. This does not reconstruct an ancient Nile canal or change naval routes.

## Repeat the review

- Run node tools/build-isthmus-cuts.mjs to regenerate the bundled geometry after a shoreline update.
- Run node tools/coast-review.mjs against the local preview at desktop and phone widths. Repeat with SPQR_SUEZ=1 for six views of the isthmus.
- Run node tools/political-land-wash-browser-smoke.mjs for English desktop and Chinese phone. At 14° E, 40° N the sampled sea alpha stayed zero. Importing a changed owner at Rome changed the sampled tint and the stroke count from 192 to 204. Advance a month and check for errors.
- Run node tools/hosted-political-smoke.mjs after deployment to check the live map layers and mode switching.
