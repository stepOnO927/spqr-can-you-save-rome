# Map provenance and limitations

Both campaign views project the same reconstructed operational districts from `context-areas.js`. The SVG map opens the theater and its source note from either the town or the dashed footprint. Only the existing route and order rules can authorize movement. Map Lab fills each district according to the current mode and reported information. [District notes](map-lab/SOURCES.md#campaign-districts) explain how island and oasis components preserve intervening gaps.

## Eastern historical references in the shared campaign

Seshat Global History Databank, [Cliopatria v0.2.1](https://github.com/Seshat-Global-History-Databank/cliopatria/tree/v0.2.1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Download the tagged `cliopatria.geojson.zip` outside the project and run `node tools/extract-eastern-outlines.mjs ../cliopatria.geojson.zip`. The extractor verifies the pinned archive digest, selects POLITY records spanning year −49 and retains the component containing Chang’an or Bactra. It rounds coordinates to five decimals and drops unrelated attributes and detached parts.

The Han Dynasty record (`cn_western_han_dyn`, −50 to −37) and Yuezhi record (`af_tocharian`, −50 to 0) are two general reconstructions. The inclusive year filter follows the western extraction. A point inside an outline qualifies for a navigation shortcut only. No sovereignty over an oasis is inferred. The dataset supplies neither administrative boundaries for these campaign districts nor military intelligence. Bactra is used as a campaign anchor without assuming the location of a capital. See [the derived features](eastern-outlines.js).

## Eastern town points in the shared campaign

The four county names and their commanderies or metropolitan district follow [Han shu, Geography](https://zh.wikisource.org/wiki/漢書/卷028). The game uses 長安 under 京兆尹, 雒陽 under 河南郡, 成都 under 蜀郡 and 敦煌 under 敦煌郡. Positions reuse the approximate city anchors from the [Han scenario](han/data.js). No later census totals were projected back to the opening.

[Ancient Merv](https://whc.unesco.org/en/list/886/) covers successive sites in an oasis. [Bactra](https://www.iranicaonline.org/articles/bactria/bactria-i-pre-islamic-period/) is represented near Balkh. Both reuse [march anchors](march-geography.js). The single marker abstracts changes in urban location. Opening allegiance follows the scenario's theater owner, including the Yuezhi assignment at Bactra. The sources do not establish the exact political boundary or garrison in 49 BCE. Coordinates are approximate. Local population, militia, fortification, stocks, transport cost and outpost capacity are game parameters.

## Political geography

- **Cliopatria v0.2.1**, Seshat Global History Databank: Roman Republic, Ptolemaic Kingdom, Numidia, Mauretania, Armenia, Parthian Empire, Galatia and Cimmerian Bosporus, using records whose inclusive year ranges contain −49. Source: [repository and dataset](https://github.com/Seshat-Global-History-Databank/cliopatria); [Bennett et al., Scientific Data (2025)](https://doi.org/10.1038/s41597-025-04516-9). Data licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The data is transformed, grouped and rounded for this game. The authors stress that ancient boundaries are uncertain and maps present one interpretation.
- **Ancient World Mapping Center**, [Roman geography c. 60 BCE](https://github.com/AWMC/geodata/tree/master/Cultural-Data/political_shading/roman_empire_bce_60), derived from the Barrington Atlas and OpenStreetMap; [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Features are grouped geographically and intersected with the Cliopatria 49 BCE Roman extent; coordinates are rounded to four decimal places. The adapted database is `historical-territories.js`. These shapes are a nearby-date reference, not a surveyed set of borders for 49 BCE.
- **Natural Earth**, [public domain](https://www.naturalearthdata.com/about/terms-of-use/), 1:110m land and river vectors, geographically filtered for this map.

## Transformations and game representation

AWMC features are grouped into Italy, Narbonensis, Greece, Hispania, Asia, Syria, Sicily and Africa. Their approximate contemporary extent is intersected with the Cliopatria Roman Republic polygon for −49. The northwest remainder of the 49 BCE Roman outline outside those AWMC shapes is shown as Further Gaul. Other unmatched portions of the Roman outline are left in a neutral base color; they are not treated as separate state ownership.

The Galatian (-49 to -28) and Cimmerian Bosporan (-63 to 67) polygons are the source's broader dated political extents. Their separate theater markers remain approximate navigation anchors; the Bosporan marker lies in the strait between parts of the source polygon. The polygons do not establish Deiotarus' or Pharnaces' precise internal limits, ownership of individual cities, or the game's starting control.

These sources do not provide a separate, verified 49 BCE polygon for every gameplay theater. Italy, Hispania and the Greek area therefore each contain multiple simulation theaters inside a **single** source-derived outline. Mixed ownership is drawn with stripes; no internal stripe edge represents a territorial boundary. Clicking such an outline selects the nearest theater anchor, and the theater picker allows exact selection. Illyricum has no verified matching polygon in this map and remains playable through the theater picker and its army markers; it is not assigned a misleading Greek outline. Dates, command allegiance, disputed influence, and border precision must not be inferred from the lines as if they were cadastral surveys.

The underlying source datasets have different source scales and chronologies. Coastal clipping, rounding, intersection and omission of unmatched fragments modify them. Starting military numbers and faction control are game rules, not measurements of ancient populations or political consensus.

To reproduce the adapted file, download and unzip the Cliopatria v0.2.1 GeoJSON and download the AWMC `roman_empire_bce_60.geojson` file at the links above. From the project directory, install `polygon-clipping` as a local development dependency and run `node tools/build-historical.cjs <cliopatria.geojson> <awmc60.geojson> historical-territories.js`. The tool selects dated records, groups AWMC feature IDs by geographic location, intersects shapes and rounds coordinates. The original datasets remain available from their respective publishers under the licences above.


## Internal boundaries and Illyricum research

* Džino, *Illyricum in Roman Politics*, chapter 5, describes Caesar’s eastern Adriatic command as lacking strictly defined borders: https://www.cambridge.org/core/books/abs/illyricum-in-roman-politics-229-bcad-68/construction-of-illyricum-caesar-in-illyricum-and-the-civil-wars-5944-bc/8C06B68D9FE789689625316A7B7A4E5B. Šačić Beća discusses the lack of fixed borders and regular administration: https://hrcak.srce.hr/file/443309. The selectable Salona marker represents a game theater, not a territorial polygon. Salona and Issa had different allegiances during the war: https://www.armus.hr/en/collections/roman-provincial-collection. Starting ownership is a game simplification.
* The Rubicon was a boundary of Cisalpine Gaul, but its modern identification is disputed: https://pleiades.stoa.org/indexes-old/river/late-antique?b_start%3Aint=360. The diamond marks the approximate modern Rubicone area, not a surveyed ancient course.
* Castulo / Saltus Castulonensis is a cited reference for the division between Republican Spanish provinces: https://www.mdpi.com/2071-1050/14/18/11581. The diamond marks the approximate Castulo area; a complete boundary cannot be inferred from this point.
* Both diamonds are approximate visual references, not reconstructed border lines.

## Procedural frontier geography

The generated Syrian dry-frontier point is an approximate game location west of [Palmyra, an attested oasis and settlement](https://pleiades.stoa.org/places/668331). The generated Gaul forest point lies north of [Avaricum](https://pleiades.stoa.org/places/138207), and the Upper Egypt desert-margin point lies northwest of [Syene](https://pleiades.stoa.org/places/786123). Pleiades supports those nearby historical anchors only. It does not establish any simulated point's terrain classification, settlement, occupancy, population, political control or sovereign border. The remaining generated wilderness points have no linked historical anchor yet and remain unverified gameplay classifications, not mapped ancient tracts.

## Eastern Parthian campaign corridor

[Richard N. Frye, Encyclopaedia Iranica, Commerce iii](https://www.iranicaonline.org/articles/commerce-iii/) describes the route from Hamadan via Ray and the Caspian Gates to Hecatompylos, continuing to Herat with a branch toward Marv. The itinerary is later than the scenario. We compress it to four consecutive commands from Media through Margiana and use approximate straight-line anchor distances. Hecatompylos is placed in the Damghan vicinity. Herat and Merv reuse the Aria and Margiana coordinates of the Han trade map.

All three anchors fall inside the same Cliopatria v0.2.1 Parthian outline used for 49 BCE. Internal boundaries remain unresolved. Garrison strength, religious shares, levy allocation, attrition and travel times are game estimates. In the classic campaigns the western military network ends at Merv. Merchants can travel further under the existing trade rules. A transit agreement for Media grants no military rights further east.

New campaigns give the sparse corridor one candidate in the wider polity lottery. A seed selects the Hecatompylos vicinity, the [Hari Rud valley near Herat](https://www.iranicaonline.org/articles/herat-i/) or the [Murghab oasis at Merv](https://whc.unesco.org/en/list/886/). None is guaranteed. These sources support geographic context only. The point, people, government, population, strength and resources are simulated. Older saves retain their existing local communities, IDs, theater assignments and diplomacy.

## Optional Southern Route campaign

[Hanshu 96A](https://zh.wikisource.org/wiki/漢書/卷096上) describes a southern route from Shanshan to Shache and west over the Congling toward the Great Yuezhi and Parthia. [Yarkand](https://www.iranicaonline.org/articles/yarkand/) provides geographical context for the route through Khotan. [Bactria in the pre-Islamic period](https://www.iranicaonline.org/articles/bactria/bactria-i-pre-islamic-period/) discusses multiple chiefs in Bactria. A single Yuezhi command at Bactra simplifies that political geography.

The campaign links Merv, Bactra, Puli, Shache, Yutian, Qiemo and Shanshan. The existing eastern trade map supplies approximate anchor points. The dashed lines mark playable campaign districts with uncertain historical extent. Connecting lines, distances, intermediate stops, guard strengths, religious shares, diplomatic delays and a December–February closure are simulation choices. No source establishes exact borders, a continuous Roman military road or standing permission for a foreign army. The five courts have historical names. Each start generates fictional officeholders and garrisons separately from the lottery for autonomous local communities.
