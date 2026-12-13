# Pelusium's Pelusiac embarkation — 13 December 2026

## Why this port

The grand campaign had 53 tagged ports but only 48 with an army sea destination. Pelusium was an especially clear inconsistency: the game marked it as a port at the eastern Nile Delta and permitted ordinary fleet use there, yet offered no army embarkation edge. [Stanley, Bernasconi and Jorstad](https://profiles.si.edu/display/sro_55946) describe Pelusium as an ancient port fortress with Mediterranean access and later loss of its sea and Pelusiac-branch connections. [An archaeological site report](https://archive.archaeology.org/online/features/pelusium/) describes eastern-Mediterranean ships reaching the city in the Graeco-Roman period and Pompey's arrival there in 48 BCE. Those sources support the port function, not a documented Pelusium–Halicarnassus troop voyage or a surveyed 49 BCE shoreline.

## Change and limits

A Pelusium–Halicarnassus operational sea edge now connects the port to the existing eastern Mediterranean network. The generated 839 km course bends around the **modern** GSHHG land mask. The former straight segment had about 68 km across modern land, mostly the Nile Delta; the sampled water route now passes the land-mask audit with no interior land crossing or endpoint approach beyond the current 9 km tolerance. These are game distances, not ancient sailing instructions. The existing Alexandria–Pelusium land road remains a land road.

Embarkation requires a transport-capable fleet at Pelusium, the normal 8¤ fare and six months for the tested 4,700-person Egyptian guard. The route preview identifies the Pelusiac approach in English and Simplified Chinese and says the 49 BCE shoreline and large-force landing capacity are not surveyed. The connection raises army-linked ports to **49 of 53**. Burdigala, Narbo, Arelate and Hispalis still lack army sea edges; their river or lagoon access needs separate evidence and capacity review.

## Verification

- All 43 army sea corridors pass the modern-land-mask audit.
- The 195 focused naval rules pass, including a no-transport refusal, paid transport order, serialized save upgrade and completed landing at Halicarnassus.
- The real atlas route passes English and Chinese preview text, a 390-pixel Chinese view without horizontal overflow, actual order, midway save/load, completed landing and no page or asset errors. Captures: `outputs/pelusium-crossing/pelusium-route-en-1440.png` and `pelusium-route-zh-390.png`.
- The full rules suite passes 908 tests.
- Three matched ordinary-resource, 120-month AI futures (seeds 29, 503 and 2027) had identical normalized campaign state with and without this single edge. The comparison excludes each new campaign's random `legacyRunId`; it includes the rest of the saved state. This shows no change in those observed AI futures, not that all strategies or seeds are unaffected.

The historical Pelusiac mouth and marshes are not drawn as a reconstructed 49 BCE coastal landscape. The path is a transport-gated strategic approximation. Broader Egyptian maritime balance and physical-device performance remain open.
