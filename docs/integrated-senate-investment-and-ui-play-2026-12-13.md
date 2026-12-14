# Integrated Senate investment and interface play — 13 December 2026

**14 December follow-up:** This is the pre-fix baseline for the mapped timber supply issue. Seven owned timber-resource hills had provided zero natural wood because the collection rule checked only `forest` terrain. The corrected paired routes, limits and browser checks are recorded in [the timber supply audit](mapped-timber-supply-2026-12-14.md).

## Actual interface route

`tools/online-long-play.mjs` now supports an offline same-source route when the local Chrome process cannot resolve the public preview hostname. `SPQR_LONG_PLAY_MONTHS=48 node tools/online-long-play.mjs` played a Standard Senate campaign through the rendered atlas controls. It inspected the 5,200 Italian levies and unknown enemy estimate, sent scouts, received a dated report, ordered an attack, advanced 48 months, saved and loaded, changed language and map mode, formally ended the campaign, downloaded and imported the ended save, and opened the Legacy museum. It recorded six battles by January 45 BCE, 64 Senatorial territories, 1,061¤ treasury and food at its then-current 400-unit cap. While unfinished, `achievementState.finalized` stayed false at each six-month checkpoint and the achievement reveal panel was absent. Formal ending changed Legacy Laurels from 150 to 645, recorded five earned achievements and one archive entry. Reimporting the ended save left those three values unchanged. There were zero page errors and zero missing same-origin responses.

This path makes only one player-directed attack after scouting. The later treasury growth is evidence of limited spending in this particular route, not by itself an economy bug or a complete balance judgment. The hosted URL did not resolve in the local shell browser (`ERR_NAME_NOT_RESOLVED`), so this 48-month run was against identical checked-out source through Playwright's local route. A separate in-app browser opened the READY public deployment at commit `170b3428`, entered a fresh Senate atlas, displayed land and sea, opened Development, and read the new Bridge Engineering SVG path and cited text. That hosted check does not establish a hosted 48-month result.

## Paid player orders with military decisions

`node tools/senate-integrated-investment-audit.mjs` compared the same Standard Senate seed and public-information military policy for 120 months with or without paid development. The military policy began with scouts, levy reinforcements and Pompey's move, then revisited the nearest legal Caesarian front every third month. It attacked only when a recent dated estimate, own strength and morale met its rule; otherwise it scouted or reinforced. The paid path researched six cards, adopted five ideas across five categories, and built three workshops in each seed. Both paths declined settlement offers and serialized/upgraded their saves every 24 months. These are simulated player orders through the actual engine, not a rendered browser run.

| Seed | Paid path | Attacks | Battles | Senate regions at month 120 | Roma | Treasury | Stability | Workshops |
| --- | --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| 101 | No | 5 | 5 | 57 | Caesar | 970¤ | 57 | 0 |
| 101 | Yes | 6 | 6 | 57 | Caesar | 549¤ | 80 | 3 |
| 503 | No | 2 | 5 | 69 | Senate | 1,914¤ | 57 | 0 |
| 503 | Yes | 2 | 5 | 69 | Senate | 1,686¤ | 80 | 3 |
| 2027 | No | 4 | 10 | 71 | Senate | 2,639¤ | 57 | 0 |
| 2027 | Yes | 8 | 11 | 76 | Senate | 2,487¤ | 80 | 3 |

The funded path remains solvent in all three futures and changes a real war in seed 2027, but this sample does not isolate the numerical value of one idea: construction, diplomacy, AI responses and later orders can diverge. It does not prove the entire 50-idea catalog balanced. It does show that a five-category paid plan and continued army decisions can coexist for ten years while still leaving large late treasuries and an unresolved Roman war in seed 101. The next useful tests are different spending plans, lost-Rome recovery choices, active naval opposition and at least one long rendered multi-civilization route.
