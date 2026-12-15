# Main campaign political identity legend — 15 December 2026

The basin map already separated teal sea from pale land and clipped its faction wash to the GSHHG land shape. Its north/scale cartouche, however, explained only sea and land. In Political mode the wash is deliberately faint to preserve terrain and avoid pretending that the generated operational cells are surveyed ancient borders. The color of the two civil-war parties was therefore easy to miss, especially on a phone.

The cartouche now shows a Caesar red and Senate blue-gray swatch with their English or Chinese names. The swatches use the exact `identity.js` map colors used by the SVG territory fills. Terrain mode hides the faction row, and the accessibility label describes approximate control only when Political mode is active. Ownership, coastline, relief and combat data are unchanged.

On narrow screens the bottom map credit now lists all four source groups and the approximate-border caveat in a shorter line, with slightly larger type. The full wording remains on desktop and the Sources area retains the detailed provenance. This removes several lines of tiny text from the playable phone map without hiding the source names.

![English desktop political map with faction key](images/main-political-legend-en-2026-12-15.png)

![Chinese phone political map with faction key](images/main-political-legend-zh-phone-2026-12-15.png)

I also compared two stronger political-wash treatments on identical browser cameras: 0.42 opacity with the current blur and 0.38 opacity with a narrower blur, against the released 0.30 opacity. The extra saturation made Caesarian Gaul pinker but did little to identify Senate territory. The narrow blur made generated inland cell edges more apparent. Neither treatment was accepted; repeatable captures are in ignored `outputs/main-political-intensity-trial/` and the same-camera tool is `tools/main-map-political-intensity-trial.mjs`.

The actual English 1440-pixel, Chinese 390-pixel and English 320-pixel Political/Terrain browser routes passed at overview and closer cameras. The updated smoke verifies the faction row appears only in Political mode, matches the language and uses the exact map colors; it also checks the compact source credit. All 121 selectable areas rendered with no cartouche/control or cartouche/label collision, page error or missing local asset. `tools/audit-site-coast.mjs` checked all 121 displayed site anchors against the bundled modern coast and found none offshore. The complete Node rule suite and main-map/detailed-atlas round trip passed. The [public preview](https://spqr-independent-preview.vercel.app/) was confirmed READY at commit `0e1c8656ffc9a26a0dde092d0eb3ab8d0fbf2d1f`; the same three-width bilingual map route passed there with no same-origin asset error.

This improves map interpretation but does not complete the requested cartographic redesign. Ancient shoreline, approximate operational boundaries, broader art direction and physical-device acceptance remain open.
