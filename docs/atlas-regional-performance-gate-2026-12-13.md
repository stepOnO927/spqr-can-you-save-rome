# Regional atlas terrain performance gate · 13 December 2026

The earlier native zoom-7 color relief clarified Alpine and Italian ridges, but requesting and shading it from camera zoom 6.2 has a measurable cost. `tools/atlas-regional-performance.mjs` serves the same local build to fresh browser contexts in baseline/current/current/baseline order, with one Alpine camera and identical scripted pan. The baseline restores the former zoom-6 color wash and zoom-7 threshold in the served style. The measurement counts `requestAnimationFrame` callbacks, not presented GPU frames.

| Path at zoom 6.5 | Former baseline | Earlier fine color before gate | Current gated style |
| --- | --- | --- | --- |
| 1440 px, AMD Radeon 860M via D3D11 | 95.2–96.4 callbacks/s | 88.7–88.9 callbacks/s; 18 extra zoom-7 tiles, 1.53 MB | Same desktop fine color; no >50 ms gaps in the paired run |
| 390 px, SwiftShader | 19.5–22.2 callbacks/s | 15.8–16.0 callbacks/s; 9 extra tiles, 0.79 MB | 16.8–16.9 versus baseline 17.0–17.3; zero extra zoom-7 tiles |
| 390 px touch emulation, AMD D3D11 | — | — | 119.9–120.9 versus baseline 117.6–117.8; zero extra zoom-7 tiles |

The desktop acceleration supports the sharper regional style. For coarse-pointer or software-rendered browsers, the atlas now restores the former color-layer zoom threshold and the prior intermediate zoom-6 wash. This is separate from the player's saved optional hillshade choice: enabling hillshade does not force the earlier, more expensive color layer on these devices. Native zoom-7 elevation still appears at camera zoom 7 as before.

The paired samples are one Windows computer, headless Chrome, local files and short Alpine pans. Run-to-run callback variation is visible even within the same setup; the data shows an extra rendering cost on this GPU and a pronounced software penalty before gating, not a universal frame-rate guarantee. Touch emulation uses this Windows GPU and is **not a physical phone**. Low-end laptops, real phones, Safari and long multi-region navigation still require device testing.

After the gate, `npm test -- --test-reporter=dot` passed, and `node tools/offline-atlas-smoke.mjs` loaded MapLibre, all 121 sites, zoom-7 regional and native zoom-8/9 terrain. A repeated narrow SwiftShader paired benchmark directly asserted `land-elevation-fine.minzoom === 7` for both old and gated styles; it requested zero extra zoom-7 tiles. JavaScript syntax and diff checks passed. These checks do not claim a physical phone test.
