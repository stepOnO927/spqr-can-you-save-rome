# Close map and naval escort audit — 2 December 2026

## Close Italian terrain

The existing offline atlas was captured in Chrome at 1440 × 900 near Ariminum and Florence in terrain mode. The sea and shore are distinct, but the inland relief still reads as soft at close zoom. Three local-only changes were compared with the same camera and UI:

| Trial | Observed result | Decision |
| --- | --- | --- |
| Increase the Italian 500/1000 m contour opacity and width | The source's angular segments and coarse loops became visible. It did not give the landforms a finer edge. | Reject. |
| Replace the local z9 Terrarium DEM with 256-pixel z10 tiles using `tileSize: 128` | 165 tiles were downloaded for a small Ariminum rectangle; the browser requested 24 of them without a missing tile or page error. Foothills became only slightly more defined, and this partial tile set would create a coverage seam elsewhere. | Reject this local substitution; a whole-basin approach needs a better quality and size case. |
| Increase hillshade exaggeration in the close atlas | The screenshots showed no persuasive improvement in legibility, including a repeat that targeted every selectable hillshade layer. | Do not change production style. |

The screenshots and downloaded z10 tiles are ignored local trial outputs under `outputs/`; no DEM, opacity, or hillshade experiment was added to the playable build. The experiments were a visual check on one software-rendered Chrome setup, not a hardware art acceptance pass. A future map change should address the underlying all-basin visual language and verify several coast and inland sites, rather than just amplifying this terrain data.

## AI merchant escorts

The current `tools/naval-trade-diagnostic-audit.mjs` observer route ran three distinct 120-month campaigns with Egypt as the non-commanding player. AI factions issued active escort orders in **13, 24 and 3 months** for seeds 101, 503 and 2027 respectively. The same runs logged **11, 17 and 7** outbound voyage records below 75 route security, plus 2, 3 and 1 piracy results. No page was involved in this simulation audit.

`aiEscortTarget` uses a dated current-month trade result, an exposed outbound voyage or recent raid/piracy, and an unassigned accessible route. A low-security shipment alone does not guarantee an escort: the available armed fleet may be returning, transporting troops, patrolling, short on supply, or in reserve. The earlier statement that these observer runs never produced an escort is now superseded. These counts show that the order path is live, not that naval strategy or human-paced escort decisions are balanced. Controlled hostile-fleet and multiple-theater campaigns remain outstanding.
