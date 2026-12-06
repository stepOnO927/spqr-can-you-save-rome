# Legacy city architectural growth — 6 December 2026

Phase XVI asks for a persistent city that visibly expands as sites are purchased and whose buildings open their systems. The previous city kept all twelve functional sites, but purchase mainly changed a dark foundation plaque to a light plaque. On the scenic city backdrop, the owned sites still read as menu cards.

Each owned site now renders a distinct, lightweight SVG elevation in its existing clickable city position. The initial Curia, Archive and Arch are present on first load; the other nine appear only when purchased. Foundations remain visibly unbuilt. The elevations are illustrative game art, not reconstructions of particular buildings in 49 BCE. Building names, open/foundation text, bilingual accessible button names, feature routes, prices and profile serialization remain unchanged.

Checks on the local branch:

- `node tools/legacy-city-art-smoke.mjs`: real Chrome purchase of Museum and Temple; 3→5 buildings visibly present; reload persists both; English and Chinese, 1440/390/320 px, no horizontal overflow or site rectangle overlaps at phone sizes; Temple opens; import/export and archive route pass; no page or local-asset errors.
- `node tools/legacy-complete-city-browser-play.mjs`: imported earned-Laurel purse, purchased all nine remaining sites and four further unlocks through shop controls, checked all twelve elevations and opened every site panel, completed a Curia choice, reloaded, switched to Chinese, checked 390 px, exported and reimported the profile; one-time reward stayed one; no page or local-asset errors.
- `node --test legacy/legacy.test.js`: 33/33 pass. `git diff --check` clean.
- Reviewed `outputs/legacy-city-art/desktop-grown.png`, `outputs/legacy-city-art/mobile-320-grown-zh.png`, `outputs/legacy-complete-city/complete-city-desktop.png` and `outputs/legacy-complete-city/complete-city-mobile-zh.png`.

This resolves the specific flat purchased-plaque presentation. Phase XVI still needs further depth and pacing review through earned campaigns, and final art direction needs player acceptance. The underlying city panorama itself is interpretive.
