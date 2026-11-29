# SPQR — Can You Save Rome?

Historical strategy campaigns beginning in 49 BCE. The repository uses Node.js 22. A current browser is required.

```powershell
npm start
```

Open `http://localhost:5173` for the Roman campaign, `/map-lab/` for the terrain map, or `/han/` for the independent [Silk Road campaign](han/README.md). The terrain map loads MapLibre and geographic tiles over the network. No account is needed. Run `npm test` for the simulation tests.

The **Return to Campaign** control switches from the terrain map to the original campaign view. Government, mail, national strategy, legion design and operations can also open in a panel within the terrain map. Both flows carry campaign progress through session storage. Use a save slot to keep your progress for a later session.

## How to play

Select an army marker or open **Military**. Choose **Order march**, then click a connected theater. Use **+1 month** or **Play** to advance the simulation. Legions cost treasury, manpower, and food. Sea routes cost 8 treasury and take longer. Battles use force size, morale, commander rating, experience, supply, terrain, and fortifications. An undefended fort requires a siege. The opposing command moves and recruits under the same rules. High taxation can trigger an armed provincial rebellion. Three local save slots are available.

Choose **New campaign** to play Caesar or the Senate. Neighboring kingdoms are AI-controlled. Under **Government**, improve relations, form or break alliances, declare war, and offer peace. Allies may join offensive and defensive wars; separate peace retains current territorial control and does not end allies' wars. A stronger opponent may reject peace. AI states consider border access, relative strength, food, finances and stability. Diplomatic choices and combat ratings are gameplay abstractions.

The entire visible interface can be switched between English and Simplified Chinese without resetting the campaign.

## Historical scope and limitations

This is a game slice, not the complete game described in the master directive. Coastlines and rivers are [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) public-domain 1:110m data. Political outlines are adapted from the dated [Seshat Cliopatria v0.2.1](https://github.com/Seshat-Global-History-Databank/cliopatria), CC BY 4.0. Roman regional shapes combine Cliopatria's 49 BCE Roman extent with the [Ancient World Mapping Center c. 60 BCE polygons](https://github.com/AWMC/geodata/tree/master/Cultural-Data/political_shading/roman_empire_bce_60), based on the Barrington Atlas and OpenStreetMap and licensed [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The 60 BCE data predates the campaign by eleven years and cannot establish exact 49 BCE provincial boundaries. Both historical reconstructions contain uncertainty. `historical-territories.js` contains the adapted polygons; [MAP_SOURCES.md](MAP_SOURCES.md) describes the transformations and remaining limits.

Some simulation theaters share a source polygon. Stripes indicate mixed military control, not a historical frontier; the theater picker identifies individual game areas. Gray Roman territory has no assigned gameplay theater. Starting troop numbers, faction control, income, and ratings are gameplay estimates. The opening puts Pompey in Rome; events are conditional on play.

The map prototype includes historical characters, interpretive portraits, health, succession, espionage, and dated faction-specific intelligence. Letters and audiences can take time, be lost, or receive no useful reply. These are evolving gameplay models, not complete historical reconstructions. Precise province geography, broader AI and diplomacy, and a fully integrated campaign interface remain incomplete. The campaign includes research, construction, religious policy and population satisfaction. Older supported saves are upgraded when loaded.

New campaigns begin with foreign army sightings only in a faction's own theaters or adjacent theaters, including linked sea routes. Later observations update these dated reports; a disappeared or moved army can leave an outdated sighting. This is a coarse gameplay model, not literal visibility or a historical claim. Existing saves retain their accumulated reports.

## Code layout

- `data.js` — theaters, routes, factions, initial armies, sources
- `historical-territories.js` — dated polity outlines and adapted Roman polygons; see `MAP_SOURCES.md`
- `engine.js` — pure simulation operations and AI
- `app.js` — UI and localization
- `map-lab/` — terrain-map prototype, character panels and tutorial
- `view-handoff.js` — temporary campaign transfer between the two views
- `style.css` — historical atlas style
- `engine.test.js` — gameplay checks

No commercial game art or maps are copied. The schematic coastline and interface are original.

