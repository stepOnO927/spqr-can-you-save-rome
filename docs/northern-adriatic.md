# Northern Adriatic ports and terrain keys

[Strabo, Geography 5.1.7](https://beta.perseus.tufts.edu/urn%3Acts%3AgreekLit%3Atlg0099.tlg001.perseus-eng4/section%3A5.1.7/) describes the canals of Ravenna, their bridges and ferries, and the exchange of river and tidal water. [Section 5.1.8](https://beta.perseus.tufts.edu/urn%3Acts%3AgreekLit%3Atlg0099.tlg001.perseus-eng4/section%3A5.1.8/) describes a river voyage of more than sixty stadia to Aquileia. The notes use the Hamilton and Falconer translation at Perseus. The two locations have different access histories. The length of the voyage belongs to Aquileia.

[The chronology of the Geography](https://www.strabo.ca/when.html) is debated. The text postdates the campaign opening. Its descriptions support port access but cannot locate the exact channels of 49 BCE. The map retains its modern coastline and separately identified later Ravenna ridge reconstruction. No new land, sea route or transport capacity follows from these accounts.

## Reading the map

Open a town and expand its historical note. The links go directly to each passage. On close approaches where the name shifts away from a standard, a leader now connects it to the faction diamond at the town's projected position. Previously the diamond traveled with the displaced name.

Terrain mode compares the viewport bounds to the actual line and polygon coordinates. The Po shoreline, Ravenna beach and river ridges, and Roman drainage keys follow their separate sources from zoom 8.2. The approximate Fucino lake key appears from the detailed settlement scale at zoom 6.2. The test uses geographic bounds. It does not subtract areas obscured by interface panels.

Run `node --test test/historical-waters.test.js` and `node tools/ravenna-landforms-smoke.mjs`. For both ports set SPQR_RELIEF_SITES to cisalpine,t003, SPQR_WATERS and SPQR_ANCHORS to 1 and run `node tools/coast-review.mjs`. Repeat with SPQR_ZH set to 1. The route pans from 12.22° E to 14.3° E at 44.4° N, checks shoreline rendering and keys, visits both towns at zoom 9.05, checks projected positions, opens the notes and checks the linked sections at 1366 and 390 pixels.
