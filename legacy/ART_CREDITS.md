# Legacy city illustration

`assets/republican-rome-city.webp` is an original AI-generated, interpretive backdrop made with the built-in imagegen tool. It is not an archaeological reconstruction or a surveyed map of Rome in 49 BCE. Unlockable landmarks, their positions and their open/foundation states are separate game UI.

Final prompt:

> Historical-scene production asset for a strategy game's persistent Rome city hub, wide landscape 3:2 composition. Oblique aerial painted cartographic view of Republican Rome around 49 BCE: warm limestone and terracotta rooftops, compact ancient street blocks, small workshops and courtyards, a broad pale stone forum plaza near the center, the winding Tiber visible along the far right edge with a modest stone bridge, seven low hills suggested by topography, distant hazy countryside. Detailed but controlled hand-painted architectural model style, crisp roofs and legible roads, elegant aged parchment earth tones with muted olive greenery and blue-green river, soft late-afternoon light. Buildable landmarks will be overlaid separately by code, so keep the forum and several open parcels clear and avoid any monumental focal building that would conflict with them. No Colosseum, no Imperial-era triumphal monuments, no domes, no modern buildings, no fantasy, no people as focal subjects, no labels, no text, no logos, no interface elements. The visual should feel like a beautifully crafted isometric city plan rather than a photographic satellite image.

The 1536 × 1024 generated PNG was converted locally to WebP quality 84 for the bundled game asset (585,428 bytes). The original generated PNG is not required at runtime.

The Museum's bronze senatorial decree icon is original inline SVG artwork. It is a schematic plaque with abstract incised lines, not a copy or transcription of an ancient inscription. The exhibit text is informed by the [Kunsthistorisches Museum's Bacchanalia bronze tablet record](https://artsandculture.google.com/asset/senatus-consultum-de-bacchanalibus/zAEr3v_5qUsieA). That earlier object is presented as a teaching reference, not as an artifact from the game's 49 BCE campaign.

## Museum exhibit source review

The following seven exhibit pictures are schematic game art, not photographs or claims that a particular object survived from the player's campaign. Existing object IDs and unlock conditions remain unchanged in saved profiles. The Pompeian denarius, Republican sword, and sanctuary lamp now have original object-shaped SVGs rather than generic symbols. The new Massilia tower is a separate optional collection purchase.

| Exhibit | Historical comparison | Limit in the game |
| --- | --- | --- |
| Caesar portrait | [Vatican Museums, *Julius Caesar*](https://www.museivaticani.va/content/museivaticani/en/collezioni/musei/museo-gregoriano-profano/cesare-c-d--chiaramonti.html) dates its comparison bust probably to 30–20 BCE. | The game's generated portrait is interpretive; the museum reference was probably made after Caesar died, so it cannot be presented as an observed 49 BCE likeness. |
| Pompeian denarius | [Museums Victoria, NU 2181](https://collections.museumsvictoria.com.au/items/54758) catalogs a 49–48 BCE silver issue under Pompey's authority with Numa on its face and a ship's prow on the reverse. | The game's two-face coin diagram is original, not a photograph, exact facsimile or portrait of Pompey. |
| Republican sword | [*Greece & Rome*, study of the *gladius Hispaniensis*](https://www.cambridge.org/core/journals/greece-and-rome/article/new-sword-from-spain-the-roman-adoption-of-the-gladius-hispaniensis/0165E9027FEAF09D7B29C3C2540E1770) reviews pre-49 BCE archaeological swords and differing blade forms. | The original single-sword drawing does not depict an excavated weapon from this campaign or a universal blade form. |
| Cato portrait | The [Capitoline Museums catalog, Scu 565](https://capitolini.info/scu00565/?lang=en) rejects an old identification of a late Republican head as Cato. | The game's Cato portrait model is imaginary. The catalog does not establish the appearance of Cato the Younger. |
| Tyrian purple | The [Metropolitan Museum of Art's Phoenician trade essay](https://www.metmuseum.org/exhibitions/listings/2014/assyria-to-iberia/blog/posts/phoenicia-and-the-bible) describes murex purple and its Mediterranean trade. | The color swatch is interpretive, not an excavated or surviving 49 BCE textile; buying it in the fictional Harbor Office does not prove a particular shipment. |
| Sanctuary oil lamp | A [University of Amsterdam archaeological review, p. 80](https://pure.uva.nl/ws/files/995020/76469_06.pdf) records oil lamps among material from the sanctuary of Juno Gabina alongside votive terracottas. | The original terracotta lamp diagram is schematic. A lamp's presence at the sanctuary does not prove every lamp was offered, or date a particular lamp to 49 BCE. |
| Massilia siege tower | [Caesar, *Civil Wars* 2.8–10](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/2A%2A.html) describes a brick tower and covered timber approach built by his side during the siege of Massilia in 49 BCE. | This is Caesar's participant account of one siege. The game's original SVG is a schematic of the reported works, not a surviving ancient model or proof of a standard Roman tower design. |

The Library's Massilia source dossier is a separate, original inline SVG icon unlocked by a three-step player reading exercise. Its choices distinguish Caesar's report of one brick tower, his participant-side perspective, and the modern Museum drawing. The dossier is explicitly a modern player record, not an excavated ancient document. The reward is tracked once per Legacy profile and has no campaign research effect.

## Museum cases

The 26 illustrations in artifact-art.js are original vector artwork for game rewards and teaching models. Tablet markings, seals, routes and trophy ornament are decorative. The victory map shows a symbolic route. Its record panel uses the actual finalized achievement evidence. Caesar and Cato use the existing full-size game portraits in assets/portraits. Both are interpretations. The original five object diagrams and their source notes remain in museum.js.

## Landmark miniatures

The twelve completed sites in `city-architecture.js` are original SVG game art. The common projection draws roofs, arcades, podiums and shaded facades from local coordinates. The harbor uses a sail and quay, the camp uses tents and standards, and the circus uses an elongated track. These symbols distinguish game activities. Their architecture, locations, scale and coexistence are illustrative. The city is a permanent gallery spanning campaigns.

Run `node tools/legacy-city-art-smoke.mjs` for the bilingual layout and keyboard checks, including all twelve keyboard targets at 320 × 620. Run `node tools/legacy-complete-city-browser-play.mjs` to visit every purchased site and check profile export, import and reward retention. These layout fixtures supply a test purse in a temporary browser.
