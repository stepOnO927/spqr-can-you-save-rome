# Central Mediterranean march corridors

This pass reviews five river flags and redraws a sixth, adjoining road. The geometry is schematic. Distances are game estimates from the campaign projection. Crossing costs represent access for an army, and the existence of an ancient route alone does not establish the condition of a particular bridge in 49 BCE.

## Rome and Spoletium

The road approaches the Milvian Bridge, follows the western bank and recrosses near Ocriculum before continuing toward Narnia and Spoletium. [Rome's tourism office](https://www.turismoroma.it/it/itinerari/passaggio-sul-tevere-i-sette-ponti-pi%C3%B9-iconici-di-roma) dates the Milvian Bridge to 109 BCE. [Umbria's archaeological authority](https://sabapumbria.cultura.gov.it/archeologia-e-territorio/archeologia-via-flaminia/) identifies the Tiber crossing by Otricoli with the Pons Minucius. The identity and chronology of the latter are less secure. [The CNR survey](https://iris.cnr.it/retrieve/0e95e9c3-ae21-48f5-8b29-a2c551b4edb6/viabilit%C3%A0_compressed.pdf#page=16) discusses the identification.

The game assumes both passages are operational. Their presence is specific to this road. It neither adds buildings to the towns nor shortens other approaches. The road takes one month and the player gains no additional speed from a bridge project here.

## Canusium and Beneventum

The approach bends toward the Ofanto (Aufidus) north-west of Canusium and continues toward the plain by Herdonia. One crossing is charged. [The municipality of Canosa](https://www.comune.canosa.bt.it/it/vivere/756081?category_id=428344) dates the Roman bridge on the Via Traiana to the first or second century CE. This later structure is not granted at campaign start.

## Liguria

From Forum Iulii, both routes follow the coastal approaches to Genua and turn inland around Libarna and Dertona. The Placentia route stays south of the Po. The Mediolanum route crosses the Po and Ticino near Ticinum. [Treccani on Libarna](https://www.treccani.it/enciclopedia/libarna_%28Enciclopedia-dell%27-Arte-Antica%29/) and the [RFI archaeological assessment](https://condivisionext.rfi.it/mimse/Documenti%20condivisi/PFTE%20Quadruplicamento%20Tortona%20-%20Voghera/03.ARCHEOLOGIA/IQ0101R22SHAH0001001A.pdf#page=196) inform the inland corridor. The Riviera waypoints imply no completed [Augustan Via Iulia Augusta](https://www.menton-riviera-merveilles.co.uk/get-inspired/themed-routes/via-julia-augusta-and-roman-times/) in 49 BCE.

## Scodra

The two roads south to Dyrrhachium and Apollonia share the same single crossing near the lower Drin by Lezhë. [UNECE's Drin basin assessment](https://unece.org/DAM/env/water/meetings/Water_Convention/2016/PMU/PIMS_4482_DRIN_Prodoc_LPACed_final.pdf#page=10) describes the former course through Lezhë and the nineteenth-century division of flow toward the Buna. Ancient channels and the precise crossing remain uncertain.

## Checks

Run node tools/river-link-audit.mjs, node tools/audit-land-routes.mjs and node --test test/central-crossings.test.js. The first screen leaves 17 candidate roads elsewhere. All 190 land links passed the modern coastline check. For the atlas set SPQR_RIVER_CASE to flaminia,drin,aufidus,ticino and run node tools/river-bridge-browser-smoke.mjs. The test uses controlled ownership and project configurations, checks both languages, submits the march and compares the actual order geometry with the preview.

## Carian approaches

[Strabo, Geography 14.1.8–10](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Strabo/14A%2A.html) describes the Latmian Gulf, the shallows and marshes at the Maeander mouth and boat access inland to Myus. The 46 km straight link between Ephesus and Miletus used modern dry ground where an army could have encountered the gulf. A modern land mask alone cannot check this.

The game now takes both columns inland, crosses the Maeander once, then turns south around the eastern end of the gulf. The Miletus road turns back west (122 km in the simulation), while the Halicarnassus road continues south (138 km). The shared crossing, turns, distances and one-month unbridged delay are design estimates. No particular ford, permanent bridge or exact shoreline is claimed for 49 BCE. The coastal artwork still uses the modern mask.

Run the river browser smoke with SPQR_RIVER_CASE=maeander,caria for both directions of bridge placement across the two scenarios. The rules tests cover both march directions on each link and reload in transit.
