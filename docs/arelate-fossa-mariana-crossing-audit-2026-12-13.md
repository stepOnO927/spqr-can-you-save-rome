# Arelate and the Rhône delta crossing — 13 December 2026

## What the sources support

[Caesar, *Civil Wars* 1.36](https://classics.mit.edu/Caesar/civil.1.1.html) says twelve warships were built at Arelate and sent to Massilia in 49 BCE. The [French Ministry of Culture's Port de Fos account](https://archeologie.culture.gouv.fr/archeo-sous-marine/en/port-de-fos) describes the Marius canal between the Rhône and Gulf of Fos, and explicitly says its course is still being researched. [Juncker and colleagues' 2025 geoarchaeological study](https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/France/Camargue/CanaldeMarius-Juncker2025.pdf) reports evidence consistent with a navigable ancient canal and calls for further archaeological identification. None of these establishes the exact channel in January 49 BCE, an Arelate–Emporiae army voyage, or the carrying capacity for 4,000 soldiers. The game labels this as an operational option, not a reconstructed voyage.

## Implementation and geographic gate

The optional Arelate–Emporiae route is 281 game km. Its first eight short legs depict a schematic Rhône-delta/canal approach in teal; the remaining legs are ordinary gold open-sea sailing. The line is checked every 2 km against the same bundled **modern** GSHHG land mask as the atlas. Roughly 36 km of the schematic approach lies over land in that mask, contained inside 4.60–4.93°E and 43.35–43.69°N; the full route intersects 37 km of modern land, including the landing approach. No interior open-sea leg crosses more than the normal 2 km mask tolerance. The modern mask neither proves nor disproves the ancient channel. The audit fails if the schematic exception expands beyond eight legs, 40 km within the delta, or the stated bounding box.

Armies use the actual transport capacity, fleet readiness, embarkation cost and three-month travel system. A staged fleet makes a direct sea order eligible when it ties the longer land detour; with no fleet, the original land route remains. If the land route is blocked, insufficient transports produce the normal capacity warning. The route works in both directions. The warning on the order preview names the uncertainty in English and Simplified Chinese.

The first three 120-month AI comparisons exposed a separate reconnaissance defect: an army at Arelate treated the new *sea* edge as an ordinary border and scouted Emporiae without a vessel or sea travel. A first-divergence replay located the invalid scout orders in months 21 and 29. Army scouts, limited-contact probes and military recon marks now require an adjoining **land** edge, and the AI's field-border scout selection uses that same rule. The sea attack remains legal with a transport fleet; the pre-battle screen explains why field scouts are unavailable. After this correction, all three matched 120-month futures (seeds 29, 503 and 2027) have identical state hashes with and without the optional edge. That demonstrates no natural use of this edge in those three observer futures, not a broad balance verdict.

## Acceptance and limits

- `node tools/audit-sea-routes.mjs`: 45 sea routes, zero invalid; the Baetis river check still passes.
- `node tools/arelate-route-study.mjs`: measures the actual game polyline, 281 km.
- `node --test test/naval.test.js`: 197/197, including a paid order, landing and saved voyage.
- `node --test test/reconnaissance.test.js`: 17/17, including rejection of free scouts, probe, delay and recon mark across the sea.
- `npm test`: 911/911.
- `node tools/arelate-crossing-browser-smoke.mjs`: real atlas order and landing, English desktop, Chinese 390 px, reverse preview, mid-voyage save/reload, and disabled cross-water field recon, with no page errors.
- `node tools/grand-browser-smoke.mjs`: the complete campaign entrance, atlas and Legacy browser route passes.

The route is deliberately a playable strategic abstraction. A full historical coast/channel reconstruction, naval carrying-capacity study and player-directed long-war balance are still outstanding.
