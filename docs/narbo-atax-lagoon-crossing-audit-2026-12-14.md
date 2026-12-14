# Narbo's Atax and lagoon sea approach — 14 December 2026

## Historical basis and limits

The [French Ministry of Culture's Narbonne port account](https://archeologie.culture.gouv.fr/archeo-sous-marine/en/ports-narbonne) dates the colony to 118 BCE and describes the changing river, lagoon and maritime harbor complex. [Carayon and colleagues' harbour-system study](https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/France/Narbonne/Narbonne-Carayon2018.pdf#page=9) describes access through the Atax and lagoons from the colony's foundation and discusses the late Republican phases. This supports a maritime *port* near the campaign's 49 BCE start. It does not establish one exact 49 BCE channel, a transport-capable army landing, or a recorded Narbo–Massilia voyage. Later La Nautique facilities are not used as proof for the opening date.

The [Burdigala chronology and trade study](https://www.persee.fr/doc/aquit_0758-9670_2005_num_21_1_873?pageId=T9_242) emphasizes later expansion and Imperial trade. Burdigala stays a port-tagged site without an army sea edge until a period-specific route and strategic purpose can be defended; sea access in the rules is not inferred merely from a port tag.

## Game route and geography

The optional Narbo–Massilia edge is 200 game km and normally two months. It requires a real available transport fleet, sufficient capacity and the ordinary 8¤ embarkation charge. Existing land routes remain. The first plotted leg from the approximate ancient Narbo anchor toward the modern coast is a schematic Atax/lagoon approach, shown as teal dashes. Open water is shown in gold. The bundled modern GSHHG mask classifies about 11 km of the approach and 13 km in total as modern land. This is bounded by a specific route exception in `tools/audit-sea-routes.mjs`; every later leg is checked as ordinary sea. The path is an operational abstraction rather than a reconstructed ancient waterway.

## Play and regression

- The corridor audit reports 46 sea edges and zero invalid routes, including its bounded Narbo exception.
- `test/naval.test.js` starts with an 1,800-man Caesar army at Narbo. Without transport ships the new direct sea option cannot be selected; with two transports it takes two months, costs 8¤, creates a live fleet transport order, survives a save upgrade and lands at Massilia.
- `tools/narbo-crossing-browser-smoke.mjs` exercises the real atlas on 1440-pixel English and 390-pixel Chinese screens, verifies the two line styles and historical warning, orders the crossing, reloads mid-voyage and checks landing and fleet arrival with no page or asset errors. The source's main map and existing ports are unaffected.
- The atlas play also exposed an unrelated-looking reconnaissance box while the friendly Massilia sea route was selected. Its target is the adjacent **land** theater Emporiae. The bilingual heading now explicitly names it as a nearby land target so it cannot be mistaken for intelligence about the selected sea voyage. The same route asserts the heading in both languages. Screenshots wait for the charting curtain to clear.
- The long historical caveat in the route preview was 11 pixels with low contrast. Its dedicated type is now 12 pixels with a brighter parchment color and 1.5 line spacing. The English desktop and Chinese 390-pixel captures show the full wording without horizontal overflow.
- `tools/narbo-route-paired-futures.mjs` compares three ordinary-resource, 120-month same-seed AI campaigns with and without the edge, upgrading each save every 24 months. The recorded seeds 29, 503 and 2027 yielded identical month hashes and final ownership/treasury; no AI army used this passage in those paths. This is a narrow balance check, not proof that all player or AI strategies have equal outcomes.

The modern coastline and broader army-carrying capacity remain historical uncertainties. Physical low-end devices and full manual long-campaign balance remain open.
