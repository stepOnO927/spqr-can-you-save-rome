# Italy and the remaining river checks

## Gameplay

Explicitly named crossings now add the obstacle after the road calculation. On a 60 km road the previous formula rounded a one-month journey plus a crossing back down to one month. Even a bridge made no difference. A named short crossing now normally takes two months or one with a completed bridge. Field March Coordination can still save one month, subject to the one-month minimum. Inferred pairs of sites tagged as riverside retain their earlier timings until their crossings are reviewed. This rule also affects the previously named short Tarraco–Ilerda road in Spain.

The tactical difference is reproducible at Spoletium. With a bridge, both Caesarian legions arrive in one month. Without one, both take two months. In the controlled Senate defense they arrive together. The Egyptian observer scenario instead lets the Senate order a counter-march during the extra month. A subsequent engagement records both Caesarian formations together on defense. These fixtures do not predict a player's outcome.

## Basis for the Italian changes

- Placentia–Mediolanum and Mutina–Verona cross the Po. [Emilia-Romagna's archaeological inventory](https://bbcc.regione.emilia-romagna.it/dettaglio-si?s_id=261065) discusses Republican control of a Po crossing at Placentia and Cremona. The operational bends avoid a modern meander at Placentia and pass east of the Mincio confluence on the Mutina link. They are approximate.
- Mediolanum–Verona crosses the Mincio. [Parco del Mincio](https://www.parcodelmincio.it/itinerari-dettaglio.php?id_iti=3064) documents a Roman road crossing this river. Neither the precise alignment nor a specific bridge on the game road is asserted. Verona–Patavium already carried the river flag and now names the Adige.
- Patavium–Bononia gets a single operational obstacle. The [hydrological survey of the Roman Po basin](https://era.ed.ac.uk/server/api/core/bitstreams/c733485b-ee20-4f84-9f6d-3b40f4e29797/content#page=71) describes multiple proposed palaeochannels. Counting each modern channel as an independent ancient crossing would overstate what we know.
- Ariminum–Arretium, Perusia–Spoletium, Ancona–Perusia and Spoletium–Arretium cross the upper Tiber on the direct game alignments. The [Bologna publication on Caesar's Italian campaign](https://amsacta.unibo.it/id/eprint/7380/1/Cesare%20conquista%20Roma%20-versione%20mod%20e%20corr.pdf#page=21) discusses the Ariminum–Arretium connection. All four delays are geographic game inferences. Ancient ford locations and specific road alignments remain unverified.
- Roma–Ostia and Ostia–Tibur now approach on the left bank. The [archaeological park's street description](https://ostiaantica.cultura.gov.it/pannelli-didattici-e-mappe/pannelli-generali/decumano-e-rete-viaria/) and [Via Ostiensis account](https://www.ostia-antica.org/vie/vie2.htm) inform the shared approach to Ostia. The onward route to Tibur is schematic.

## Remaining diagnostic

The initial 54 flagged roads comprise eight newly marked obstacles, two Ostia geometry corrections and the 44 candidates below. The independently named Verona–Patavium obstacle was already flagged as a river in the game. This inventory includes 21 long roads. Short straight-line intersections can be false positives as well. The final column identifies what to check next, without asserting that any bridge is missing.

Run `node tools/river-link-audit.mjs` for current coordinates and individual intersections. The table records this revision.

| Game road | Distance (km) | Modern river layer | Next check |
| --- | ---: | --- | --- |
| Canusium – Beneventum | 108 | Ofanto | Local banks and crossing evidence |
| Bibracte – Avaricum | 126 | Loire | Local banks and crossing evidence |
| Lutetia – Durocortorum | 130 | Marne | Local banks and crossing evidence |
| Lugdunum – Gergovia | 132 | Loire | Local banks and crossing evidence |
| Gergovia – Burdigala | 306 | Dordogne | Meanders and alternative approaches |
| Gergovia – Bibracte | 150 | Loire | Local banks and crossing evidence |
| Burdigala – Avaricum | 339 | Vienne, Dordogne | Intermediate passes and road alignment |
| Nemausus – Arelate | 28 | Rhône | Ancient channels and settlement banks |
| Nemausus – Glanum | 38 | Rhône | Ancient channels and settlement banks |
| Vienna – Glanum | 194 | Durance, Rhône | Ancient channels and settlement banks |
| Osca – Salduie | 67 | Ebro | Local banks and crossing evidence |
| Tarraco – Osca | 179 | Segre | Local banks and crossing evidence |
| Corduba – Astigi | 47 | Guadalquivir | Ancient channels and settlement banks |
| Hispalis – Italica | 7 | Guadalquivir | Ancient channels and settlement banks |
| Hispalis – Gades | 99 | Guadalquivir | Ancient channels and settlement banks |
| Corduba – Castulo | 102 | Guadalquivir | Ancient channels and settlement banks |
| Metellinum – Olisipo | 276 | Guadiana | Meanders and alternative approaches |
| Gades – Italica | 136 | Guadalquivir | Ancient channels and settlement banks |
| Italica – Astigi | 86 | Guadalquivir | Ancient channels and settlement banks |
| Castulo – Munda | 131 | Guadalquivir | Ancient channels and settlement banks |
| Olisipo – Italica | 347 | Guadiana | Intermediate passes and road alignment |
| Ephesus – Miletus | 46 | Büyük Menderes | Ancient channels and settlement banks |
| Halicarnassus – Ephesus | 115 | Büyük Menderes | Ancient channels and settlement banks |
| Sinope – Pergamum | 745 | Simav | Intermediate passes and road alignment |
| Artaxata – Armavir | 55 | Aras | Meanders and alternative approaches |
| Armavir – Tigranocerta | 361 | Murat, Aras | Intermediate passes and road alignment |
| Iol – Tingis | 786 | Moulouya | Intermediate passes and road alignment |
| Memphis – Pelusium | 181 | Nile | Ancient channels and settlement banks |
| Alexandria – Pelusium | 251 | Unnamed channel, Rosetta Branch, Damietta Branch | Ancient channels and settlement banks |
| Susa – Ecbatana | 291 | Karkheh | Ancient channels and settlement banks |
| Gergovia – Vienna | 137 | Loire | Local banks and crossing evidence |
| Forum Iulii – Mediolanum | 298 | Ticino, Po | Intermediate passes and road alignment |
| Carthago Nova – Castulo | 237 | Guadalquivir | Ancient channels and settlement banks |
| Spoletium – Roma | 95 | Tevere | Meanders and alternative approaches |
| Scodra – Dyrrhachium | 89 | Drin | Ancient channels and settlement banks |
| Scodra – Apollonia | 154 | Drin | Ancient channels and settlement banks |
| Sinope – Antioch | 663 | Kızılırmak, Ceyhan | Meanders and alternative approaches |
| Sinope – Laodicea | 744 | Kızılırmak, Ceyhan | Meanders and alternative approaches |
| Damascus – Pelusium | 483 | Jordan | Intermediate passes and road alignment |
| Sinope – Tigranocerta | 696 | Murat, Kelkit, Firat | Meanders and alternative approaches |
| Sinope – Armavir | 813 | Kızılırmak, Kelkit, Aras | Intermediate passes and road alignment |
| Tigranocerta – Arbela | 329 | Dicle | Meanders and alternative approaches |
| Ancyra – Tigranocerta | 738 | Kızılırmak, Dicle, Firat | Meanders and alternative approaches |
| Gordion – Tigranocerta | 803 | Kızılırmak, Dicle, Firat | Meanders and alternative approaches |
