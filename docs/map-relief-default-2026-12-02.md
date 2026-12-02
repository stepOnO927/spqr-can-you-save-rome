# Atlas relief default, 2 December 2026

At the Ariminum close view, the existing dynamic hillshade makes the Apennine ridges easier to distinguish from the lowlands. The older soft terrain remains available as the lighter mode. This change uses that existing map layer; it does not add a new elevation source or alter coast geometry.

The atlas now probes the browser's WebGL renderer before opening its map. On a desktop with an identifiable hardware renderer, the first visit starts with dynamic hillshade on. SwiftShader, other named software renderers, unidentified renderers, WebGL failures and coarse-pointer touch devices start with it off. The player can still toggle it; an explicit saved on/off choice always wins. The settings explanation is updated in English and Chinese. Dynamic shading continues to pause during a drag.

The 1920 × 1080 Chrome browser route on this Windows machine reported an AMD Radeon 860M renderer and correctly started with hillshade on. Dragging and zooming with relief on produced 58.95 and 57.01 animation callbacks/s; off produced 58.70 and 56.89. The software SwiftShader route correctly started off; it produced 3.06 and 2.96 with relief on and 2.77 and 4.30 off. All 304 terrain requests across those runs succeeded, with no page errors. These are `requestAnimationFrame` callback rates in one browser session, **not** actual displayed-frame timing or proof of smooth performance on other devices.

The offline atlas smoke route passed at desktop and 390-pixel widths with software rendering, including bilingual controls, map layers and saved relief preference. This default is a visual improvement for supported desktop browsers, but the whole-basin cartographic art pass, other devices and visual acceptance remain open.
