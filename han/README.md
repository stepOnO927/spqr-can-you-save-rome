# Mandate of Heaven · The Silk Road / 天命 · 丝路诸国

## Play

Open `/han/` to start an independent campaign in January 49 BCE. Select Han, an oasis kingdom, a Central Asian confederation, Parthia, Armenia, Commagene, or another listed polity. Each campaign has its own browser save under `spqr-han-save-browser`.

In the Roman campaign, enable **Mandate of Heaven** in the setup options to attach an AI controlled eastern world. Rome's **East** panel shows delayed merchant reports, and qualifying trade can travel through intermediary markets. The attached world is stored in the Roman save. The standalone `/han/` campaign uses its own save.

## One map with the Roman campaign

When the expansion is enabled, the Roman campaign map continues east past the Iranian plateau to Chang'an. Pan or zoom out to see it, or open the **East** tab, which also moves the map there.

- **One projection:** the eastern territories are drawn in the Roman map's own projection, so the Mediterranean and the East form a single map. Territories west of 51.5° E are left to the Roman campaign's own theatres (Syria, Armenia, Mesopotamia), so no polity is drawn twice.
- **Reported, not live:** eastern colours come from the latest merchant report that has reached Rome. No live eastern armies appear, and clicking an eastern territory opens its reported details in the East panel.
- **Parthia between two worlds:** the Arsacid kingdom exists in both simulations, and pressure on one front drains the other.
  - Wars on its eastern frontier, hostile armies at its eastern borders and lost eastern provinces cost the Roman-side Parthian court manpower. Under heavy pressure it also loses stability.
  - A Roman war against Parthia draws eastern Parthian troops west and weakens its defence against its Central Asian neighbours.
  - Rome hears of Parthia's eastern troubles through Syria about four months later; the East panel shows the latest such report.

## World model

- The eastern simulation runs on its own region, army, court and trade state. The historical Roman campaign remains playable without the DLC.
- Playable political centers from the Tarim Basin to the eastern Mediterranean use approximate locations. These points are **not claimed as precise 49 BCE borders**. Historical confidence and source links are recorded in `eurasia-data.js`; uncertain affiliations are modeled as adjustable dependencies, not permanent annexation.
- Caravan routes connect Chang'an, the Tarim Basin, Bactria, Parthia and the eastern Mediterranean. Caravans advance one leg at a time, pay tolls, turn back if access is lost and can be raided. Legacy saves with old Kangju relays still resolve.
- The Han emperor in January 49 BCE is Liu Xun (Emperor Xuan); Liu Shi is crown prince. The older January 48 BCE accession setup remains available internally for save and regression compatibility.
- Known rulers are recorded by name where sources support them. Unattested local rulers are left unspecified.
- Every polity has local treasury, food and manpower from the shared economy. Dependencies can grant autonomy or send limited manpower; war can break political influence. New regional AI reacts to nearby war and local resources.

## Controls

Select a polity, click a region or one of your armies, then click an adjacent region to issue a march. The inspector shows movement, supply, recruitment costs and diplomatic actions. Use the camera and mode selectors to inspect political control, terrain, local supply, taxes and your own forces. Save, load and language switching are available in the header.

## Verification

`npm test` includes 120-month simulations for Han, Shanshan, Parthia and Commagene, route disruption, dependency actions, movement rules, save/load and map modes. The playable interface was also exercised in cloud Chromium at 1366×768 and 600×800. The map of the wider world is an abstraction; province scale and military cultures are simplified for gameplay.
