# Local construction before research

The material cards show eligible new locations in current holdings. Expand a site count to see local names and the first reason other locations are excluded. A finished building or active project takes priority in this summary. Actual construction keeps its existing technology and cost checks. No land, rewards or deposits were added.

The rules for terrain, deposits, population, harvest, urban or water access, roads and port infrastructure are shared with orders. At the grand opening the Senate has Carthago Nova, Bilbilis and Castulo as potential mine sites. Caesar has Bibracte. Egypt has none. These are map assignments.

![Chinese opening survey](images/mine-preview-zh.png)

## Historical notes

- The [Appian Way park](https://www.parcoarcheologicoappiaantica.it/il-parco/storia/lappia-ieri/regina-viarum/) dates the first Rome to Capua road to 312 BCE and describes its military purpose. The revenue value comes from the simulation.
- [Rome's archaeological authority](https://www.sovraintendenzaroma.it/i_luoghi/roma_antica/monumenti/cloaca_massima) describes the Velabrum watercourse, the Forum valley and the changing functions of the Cloaca Maxima. The two upgrades distinguish drainage and wastewater. The source does not quantify illness rates.
- Oxford's [quarry survey](https://oxrep.site.ox.ac.uk/stone-quarries-database) includes suspected sites and approximate locations. Its [mine inventory](https://oxrep.site.ox.ac.uk/mines-database) describes limited iron coverage and uncertain dates. A hill or deposit tag is a design decision. Neither data set establishes 49 BCE production at every eligible location.

## Checks

Run node --test test/technology-sites.test.js and node tools/technology-sites-browser.mjs. The comparison checks 33 building types in the grand and classic games with research, materials and treasury supplied for actual order checks. The separate mine test exercises the unpaid preview, 5,999 vs 6,000 population, ownership change, construction and reloading.

## Ten-year observation

Run tools/development-long-audit.mjs with SPQR_DEVELOPMENT_MONTHS=120 and SPQR_DEVELOPMENT_SEEDS=101,503,2027. Parthia is the passive player. Snapshots follow save upgrades every 24 months. The table shows end states only. Seed 101 needs investigation into recovery from debt and zero stability. All three show large disparities in Roman construction. The preview did not change AI spending.

| Seed | Court | Holdings | Treasury | Stability | Material | Ideas | Active | Buildings |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 101 | caesar | 23 | -28 | 0 | 5 | 0 | 0 | 0 |
| 101 | senate | 78 | 404 | 100 | 24 | 10 | 9 | 46 |
| 101 | egypt | 3 | 40 | 64 | 9 | 4 | 4 | 3 |
| 101 | numidia | 3 | 32 | 65 | 12 | 1 | 1 | 2 |
| 101 | mauretania | 2 | 44 | 65 | 11 | 2 | 1 | 2 |
| 101 | armenia | 3 | 52 | 65 | 8 | 2 | 1 | 2 |
| 101 | galatia | 3 | 32 | 65 | 8 | 1 | 1 | 2 |
| 101 | bosporus | 2 | 48 | 65 | 8 | 2 | 1 | 2 |
| 503 | caesar | 43 | 60 | 89 | 10 | 5 | 5 | 3 |
| 503 | senate | 58 | 1457 | 100 | 18 | 17 | 15 | 104 |
| 503 | egypt | 3 | 52 | 64 | 8 | 6 | 5 | 3 |
| 503 | numidia | 3 | 32 | 65 | 10 | 1 | 1 | 2 |
| 503 | mauretania | 2 | 37 | 65 | 9 | 4 | 2 | 2 |
| 503 | armenia | 3 | 43 | 65 | 6 | 3 | 2 | 3 |
| 503 | galatia | 3 | 24 | 65 | 6 | 3 | 1 | 3 |
| 503 | bosporus | 2 | 48 | 65 | 8 | 2 | 1 | 2 |
| 2027 | caesar | 42 | 44 | 89 | 9 | 3 | 3 | 4 |
| 2027 | senate | 59 | 1587 | 100 | 17 | 16 | 14 | 103 |
| 2027 | egypt | 3 | 72 | 64 | 14 | 5 | 5 | 3 |
| 2027 | numidia | 3 | 46 | 65 | 9 | 1 | 1 | 2 |
| 2027 | mauretania | 2 | 44 | 65 | 10 | 3 | 1 | 2 |
| 2027 | armenia | 3 | 33 | 65 | 6 | 4 | 3 | 3 |
| 2027 | galatia | 3 | 23 | 65 | 9 | 0 | 0 | 2 |
| 2027 | bosporus | 2 | 48 | 65 | 8 | 2 | 1 | 2 |
