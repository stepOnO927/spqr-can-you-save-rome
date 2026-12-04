# Grand campaign political map control audit — 4 December 2026

The campaign atlas mixed a static reference-era ownership wash with dynamic campaign control. After a territory changed hands, the wash could still imply its original owner. At Italy zoom 5.7, the Senate's pale mark was also hard to distinguish from the parchment land.

In the grand campaign only, the fixed `control` wash now has zero opacity. The dynamic, settlement-sourced control aura is slightly stronger in political, military and maritime modes; terrain mode still hides it. Settlement labels have a wider faction-color edge, a bottom rule and a more legible controller gem. The reference map remains available outside the grand campaign. This represents approximate spheres around known controlled sites, not surveyed ancient borders or undiscovered enemy army positions.

A matched Italy screenshot and a wider zoom 4.4 view were inspected. For comparison, a uniform 0.60-opacity aura was rejected because its isolated saturated patches obscured the cartography. The shipped aura peaks at 0.28 near zoom 5.8. English desktop and Chinese 390-pixel screenshots passed without page errors. The map review now asserts that the static wash is hidden and the dynamic aura is active. This improves political honesty and visual hierarchy; a full historical art pass remains open.

The full project test suite passed: 814 tests, zero failures.
