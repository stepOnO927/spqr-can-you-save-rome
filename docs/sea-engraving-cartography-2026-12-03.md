# Sea engraving cartography review — 3 December 2026

The whole-basin atlas had readable land and coastlines but a nearly uniform water surface. I tested two local alternatives before retaining a restrained sea-chart engraving. An outward coastal wash produced spikes around islands and color spills onto land. Extending the existing close-view paper marks was too faint at basin scale. Neither trial entered the game.

The retained deterministic 256-pixel tile has sparse paired wave strokes. The new `sea-engraving` fill uses the existing GSHHG ocean source, starts at zoom 3.6, and fades to zero at zoom 7. The existing close-view sea paper starts at zoom 7. No coastline, island, territory, source dataset, ocean base color, depth claim, or combat information was changed. The English and Chinese atlas notes now identify the sea marks as decoration rather than measured depth.

Local Playwright review covered whole-basin terrain, political, military and maritime modes; Mediterranean, Italy and Adriatic scales; and Chinese maritime mode at a 390-pixel phone width. Rendered-feature checks at Mediterranean scale found the pattern over the open sea at 17°E, 38°N and none on Italian land at 13°E, 42°N. It was absent at city scale. The phone frame had no horizontal overflow. The 121-site offline atlas smoke and bilingual phone control, mode, menu and save/load smoke passed. The screens are in the ignored `outputs/atlas-sea-engraving-review/` directory.

A four-run same-camera pan measured animation callback cadence in headless Chrome at 1440 × 900. With the real AMD Radeon 860M, engraving hidden yielded 49.9 and 54.3 callbacks/s; visible yielded 52.1 and 53.5. With software SwiftShader, hidden yielded 3.6 and 3.9; visible yielded 3.4 and 3.4. These figures measure callback scheduling, not displayed frames, and do not establish mobile-device performance. No asset or page errors occurred.

The wave pattern makes the basin sea legible without obscuring army markers, but its effect is intentionally restrained. Full map art direction, finer regional topography, source-checked ancient geography and low-end/mobile device acceptance remain open.
