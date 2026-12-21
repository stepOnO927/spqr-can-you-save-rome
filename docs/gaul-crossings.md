# Rivers and marches in Gaul

## Source and geographic limits

The Allier line comes from [IGN BD TOPO®](https://www.data.gouv.fr/datasets/bd-topo-r), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/), via the [Géoplateforme WFS](https://data.geopf.fr/wfs/ows?SERVICE=WFS&REQUEST=GetCapabilities). The source feature is COURDEAU0000002000820586, modified 2026-09-11. Run `node tools/build-allier.mjs` to fetch the feature by its hydrographic code. The builder follows a connected trunk through the split reaches, simplifies to approximately 72 m tolerance and extends the mouth to the closest local Natural Earth Loire vertex. The last segment is schematic. No modern meander or bridge location is presented as a surveyed position in 49 BCE.

Caesar describes the approach to Gergovia and bridging the Allier in [Gallic War 7.34–35](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Gallic_War/7D%2A.html), and the military difficulty of crossing the Loire in [7.53–56](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Gallic_War/7E%2A.html). His earlier campaign motivates the obstacles. The road alignments, endpoints and times below are game decisions.

## Ten candidate roads reviewed

| Game road | Decision |
| --- | --- |
| Bibracte to Avaricum | One Loire crossing, north of the Allier confluence. |
| Gergovia to Bibracte, Lugdunum or Vienna | Each direct link crosses both rivers. A bridge project at each end offsets one crossing. |
| Nemausus to Arelate or Glanum | Both access the east-bank game anchors. The Arelate approach bends upstream of the modern split. The [museum in Arles](https://www.arlesantique.fr/sites/default/files/media_document/DE-Le_commerce-Livret_fiches-MDAA.pdf) documents the river and a Roman boat bridge. The game does not assume that bridge operated in 49 BCE. |
| Vienna to Glanum | Follow the east side of the Rhône, then cross the Durance. [The Ministry of Culture](https://archeologie.culture.gouv.fr/entremont/fr/les-populations-gauloises-de-provence-0) describes the regional geography. |
| Gergovia to Burdigala | Approach north of the upper Dordogne bends and treat the lower Dordogne and Garonne as one operational lowland obstacle. |
| Burdigala to Avaricum | Same lowland obstacle plus the Vienne. The [Burdigala teaching dossier](https://odysseum.eduscol.education.fr/sites/default/files/2025-03/Odysseum%2023-24%20-Une%20journee-Burdigala.pdf) describes the city's Garonne context. These two approaches follow game geography and do not identify attested ancient roads. |
| Lutetia to Durocortorum | Bend north of the Marne without an extra crossing cost. The [Paris archaeology project](https://archeologie.culture.gouv.fr/paris/fr/une-ville-structuree-par-le-fleuve) cautions against projecting the Roman road network into the Gallic period. |

The modern diagnostic now lists 34 unmarked links including 18 long ones. The previous Italian audit remains a snapshot.

## Reproducible checks

- `node --test test/gaul-rivers.test.js` checks intersections on the actual geometry and pays for both bridge projects after supplying bridge engineering. The legions march after reloading.
- Set `SPQR_RIVER_CASE=allier,durance` for `node tools/river-bridge-browser-smoke.mjs`. The scenario fixtures prebuild bridges to isolate the bilingual interface. The test compares preview and ordered coordinates, and checks both watercourses and the marching line in the rendered terrain.
- `node tools/arelate-crossing-browser-smoke.mjs` checks that the river approach and seagoing leg remain separate after an order.
