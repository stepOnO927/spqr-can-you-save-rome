import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport: {width: 1600, height: 1000}}), errors = [];
page.on('pageerror', error => errors.push(error.message));
const base = `http://127.0.0.1:${process.env.SPQR_SMOKE_PORT || 5173}`;
try {
  await page.goto(`${base}/map-lab/`, {waitUntil: 'domcontentloaded'});
  await page.evaluate(async () => {
    const {newGame} = await import('/engine.js?v=world-main-merge-1');
    const {localEntity} = await import('/local-polities.js');
    const state = newGame('senate');state.difficulty = 'standard';state.month = 3;
    state.factions.caesar.treasury = 100;
    for (const id of ['massilia', 'bibracte']) localEntity(state, id).access.caesar = state.year * 12 + state.month + 24;
    const gaul = state.armies.find(army => army.id === 'xiii');gaul.region = 'gaul';gaul.morale = 95;
    state.armies.find(army => army.id === 'viii').morale = 0;
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  });
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#advance').click();
  await page.locator('#save').click();
  const standardSave = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(standardSave.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === 'massilia').foothold?.project?.targetLevel, 1);
  assert.equal(standardSave.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === 'bibracte').foothold, undefined);
  await page.evaluate(async () => {
    const {newGame} = await import('/engine.js?v=world-main-merge-1');
    const {localEntity} = await import('/local-polities.js');
    const state = newGame('senate');state.difficulty = 'expert';state.month = 1;
    for (const id of ['massilia', 'bibracte']) {
      const site = localEntity(state, id);
      site.access.caesar = state.year * 12 + state.month + 24;
      site.foothold = {owner: 'caesar', level: 1, stockFood: 0, project: null, shipments: []};
    }
    state.factions.caesar.food = 40;state.factions.caesar.treasury = 100;
    const gaul = state.armies.find(army => army.id === 'xiii');
    gaul.region = 'gaul';gaul.morale = 30;
    state.armies.find(army => army.id === 'viii').morale = 90;
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  });
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#advance').click();
  await page.locator('#save').click();
  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  let bibracte = saved.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === 'bibracte');
  let massilia = saved.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === 'massilia');
  assert.equal(bibracte.foothold.shipments.length, 1);
  assert.equal(bibracte.foothold.shipments[0].food, 4);
  assert.equal(bibracte.foothold.stockFood, 0, 'a dispatched convoy is not already stored food');
  assert.equal(massilia.foothold.shipments.length, 0);

  await page.evaluate(async () => {
    const {newGame} = await import('/engine.js?v=world-main-merge-1');
    const {localEntity} = await import('/local-polities.js');
    const state = newGame('senate');state.difficulty = 'expert';state.month = 2;
    const site = localEntity(state, 'bibracte');
    site.access.caesar = state.year * 12 + state.month + 24;
    site.foothold = {owner: 'caesar', level: 1, stockFood: 4, project: null, shipments: []};
    const army = state.armies.find(unit => unit.id === 'xiii');army.region = 'gaul';army.morale = 30;
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  });
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#advance').click();
  await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  bibracte = saved.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === 'bibracte');
  assert.equal(bibracte.foothold.stockFood, 2);
  assert.ok(saved.armies.find(army => army.id === 'xiii').morale > 30);

  await page.evaluate(async () => {
    const {newGame} = await import('/engine.js?v=world-main-merge-1');
    const {localEntity} = await import('/local-polities.js');
    const state = newGame('caesar');state.wars = [];
    for (const id of ['narbo', 'gaul']) state.regions.find(region => region.id === id).administrativeStatus = 'occupied';
    const site = localEntity(state, 'bibracte');
    site.access.caesar = state.year * 12 + state.month + 24;
    site.foothold = {owner: 'caesar', level: 1, stockFood: 0, project: null, shipments: []};
    state.factions.caesar.food = 80;state.factions.caesar.treasury = 100;
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  });
  await page.reload({waitUntil: 'domcontentloaded'});
  const marker = page.locator('.city-marker[data-city="BIBRACTE"]');
  await marker.waitFor({state: 'visible'});
  await marker.evaluate(node => node.click());
  await page.locator('#foothold-stock').click();
  assert.match(await page.locator('#command-detail').innerText(), /current leg|当前路段/i);
  await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  bibracte = saved.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === 'bibracte');
  assert.equal(bibracte.foothold.shipments[0].route.length, 3);
  assert.equal(bibracte.foothold.shipments[0].leg, 0);
  await page.locator('#advance').click();
  await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  bibracte = saved.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === 'bibracte');
  assert.equal(bibracte.foothold.shipments[0].leg, 1);
  assert.equal(bibracte.foothold.stockFood, 0);
  assert.match(await page.locator('#command-detail').innerText(), /current leg|当前路段/i);

  const stageConstruction = async timber => {
    await page.evaluate(async amount => {
      const {newGame} = await import('/engine.js?v=world-main-merge-1');
      const {localEntity} = await import('/local-polities.js');
      const state = newGame('caesar'), site = localEntity(state, 'massilia');
      site.controller = 'caesar';
      site.foothold = {owner: 'caesar', level: 1, stockFood: 0, project: null, shipments: []};
      const army = state.armies.find(unit => unit.id === 'viii');
      army.region = 'narbo'; army.move = null;
      state.factions.caesar.food = 100; state.factions.caesar.treasury = 100;
      state.markets.regions.narbo.goods.timber.stock = amount;
      state.markets.regions.narbo.goods.stone.stock = 1;
      sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
    }, timber);
    await page.reload({waitUntil: 'domcontentloaded'});
    const massilia = page.locator('.city-marker[data-city="MASSILIA"]');
    await massilia.waitFor({state: 'visible'});
    await massilia.evaluate(node => node.click());
  };
  await stageConstruction(1);
  assert.equal(await page.locator('#foothold-build').isDisabled(), true);
  assert.match(await page.locator('#command-detail').innerText(), /construction stock is short|当地市场建材不足/i);
  await stageConstruction(2);
  assert.match(await page.locator('#foothold-build').innerText(), /timber|木材/i);
  await page.locator('#foothold-build').click();
  await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  massilia = saved.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === 'massilia');
  assert.deepEqual(massilia.foothold.project.materials, {timber: 2, stone: 1});
  assert.equal(saved.markets.regions.narbo.goods.timber.stock, 0);
  assert.equal(saved.markets.regions.narbo.goods.stone.stock, 0);

  await page.evaluate(async () => {
    const {newGame} = await import('/engine.js?v=world-main-merge-1');
    const {localEntity} = await import('/local-polities.js');
    const state = newGame('senate'), site = localEntity(state, 'massilia');
    state.difficulty = 'expert'; state.month = 3;
    site.controller = 'caesar'; site.administrativeStatus = 'administered';
    site.foothold = {owner: 'caesar', level: 3, stockFood: 0, project: null, shipments: []};
    const army = state.armies.find(unit => unit.id === 'viii');
    army.region = 'narbo'; army.move = null;
    state.factions.caesar.treasury = 500; state.factions.caesar.food = 200;
    for (const [good, amount] of Object.entries({timber: 4, stone: 4, iron: 2})) state.markets.regions.narbo.goods[good].stock = amount;
    state.markets.regions.narbo.goods.weapons.stock = 0;
    state.markets.regions.cisalpine.goods.weapons.stock = 3;
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  });
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#advance').click();
  await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  const order = saved.markets.shipments.find(shipment => shipment.buyer === 'caesar' && shipment.destination === 'narbo' && shipment.commodity === 'weapons');
  assert.equal(order?.status, 'traveling');
  assert.equal(saved.markets.regions.narbo.goods.weapons.stock, 0);
  await page.locator('#advance').click();
  await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.markets.shipments.find(shipment => shipment.id === order.id)?.status, 'delivered');
  assert.equal(saved.markets.regions.narbo.goods.weapons.stock, 1);

  const earned = await page.evaluate(async () => {
    const {newGame, tick} = await import('/engine.js?v=world-main-merge-1');
    const {generateOpeningLocalPolities, localEntity} = await import('/local-polities.js');
    const state = newGame('senate');state.wars = [];state.difficulty = 'expert';
    state.simPeace = true; // Match the peaceful depot scenario in ai-earned-foothold-chain.
    generateOpeningLocalPolities(state, 'expert', 3);
    state.factions.caesar.treasury = 700;state.factions.caesar.food = 300;
    const chief = localEntity(state, 'generated:gaul');chief.seed = 0;
    const army = state.armies.find(unit => unit.id === 'xiii');army.region = 'gaul';army.move = null;
    for (let month = 0; month < 26; month++) tick(state);
    const village = localEntity(state, 'generated-village:gaul');
    const result = {id: village.id, name: village.name[0].toUpperCase(), owner: village.foothold?.owner,
      level: village.foothold?.level, food: village.foothold?.stockFood, controller: village.controller, chief: chief.id};
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
    return result;
  });
  assert.equal(earned.controller, earned.chief);
  assert.deepEqual({owner: earned.owner, level: earned.level, food: earned.food}, {owner: 'caesar', level: 1, food: 8});
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#status').waitFor({state: 'hidden', timeout: 60000});
  const earnedMarker = page.locator(`.city-marker[data-city="${earned.name}"]`);
  assert.equal(await earnedMarker.isVisible(), false, 'Senate may not see an unreported AI village depot');
  await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.player, 'senate');
  const earnedVillage = saved.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === earned.id);
  assert.equal(earnedVillage.foothold.stockFood, 8);
  assert.equal(earnedVillage.foothold.owner, 'caesar');
  assert.equal(earnedVillage.controller, earned.chief);

  await page.evaluate(async () => {
    const {newGame} = await import('/engine.js?v=world-main-merge-1');
    const {generateOpeningLocalPolities} = await import('/local-polities.js');
    const {proposeAgreement} = await import('/agreements.js?v=world-main-merge-1');
    const {observeControl} = await import('/control-intelligence.js?v=world-main-merge-1');
    const state = newGame('senate');state.wars = [];state.difficulty = 'expert';state.month = 4;
    generateOpeningLocalPolities(state, 'expert', 5);
    const army = state.armies.find(unit => unit.id === 'xiii');
    army.region = 'anatolia';army.move = null;army.provisions = 2;army.morale = 85;
    const syria = state.regions.find(region => region.id === 'syria');
    syria.owner = 'senate';syria.legalSovereign = 'senate';syria.administrativeStatus = 'integrated';
    const anatolia = state.regions.find(region => region.id === 'anatolia');
    anatolia.owner = 'caesar';anatolia.legalSovereign = 'caesar';anatolia.administrativeStatus = 'integrated';
    for (const [host, theaters] of [['senate', ['syria']], ['galatia', ['galatia']], ['armenia', ['armenia']], ['parthia', ['parthia', 'media']]]) {
      state.relations[['caesar', host].sort().join(':')] = 70;
      if (!proposeAgreement(state, 'caesar', host, 'military_access', {access: {permittedParty: 'caesar', permittedTerritories: theaters}}).ok) throw Error(`Treaty setup failed: ${host}`);
    }
    for (const [theater, food] of [['anatolia', 10], ['galatia', 10], ['armenia', 8]]) {
      const site = state.regions.find(region => region.id === theater).localEntities.find(entity => entity.id === `generated:${theater}`);
      site.access.caesar = state.year * 12 + state.month + 20;
      site.foothold = {owner: 'caesar', level: 1, stockFood: food, project: null};
    }
    state.wars = [['caesar', 'parthia']];
    observeControl(state);
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  });
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#status').waitFor({state: 'hidden', timeout: 60000});
  await page.locator('#advance').click();
  await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  const departureArmy = saved.armies.find(unit => unit.id === 'xiii');
  assert.deepEqual(departureArmy.expedition?.nodes, ['anatolia', 'galatia', 'armenia', 'parthia']);
  assert.deepEqual(departureArmy.expedition.stagingAutoLoad, ['galatia', 'armenia']);
  assert.equal(departureArmy.move.totalMonths, 2);
  assert.equal(departureArmy.move.provisionCost, 12);
  assert.equal(departureArmy.provisions, 12);
  for (const [theater, food] of [['anatolia', 0], ['galatia', 10], ['armenia', 8]]) {
    const site = saved.regions.find(region => region.id === theater).localEntities.find(entity => entity.id === `generated:${theater}`);
    assert.equal(site.foothold.stockFood, food);
  }
  // Fund only this replay after the original, unassisted departure.
  // The first market bid must survive the atlas slot without a duplicate.
  await page.evaluate(state => {
    state.factions.caesar.treasury = 400;
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  }, saved);
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#status').waitFor({state: 'hidden', timeout: 60000});
  for (let turn = 2; turn <= 7; turn++) {
    await page.locator('#advance').click();
    if (turn !== 3 && turn !== 4 && turn !== 7) continue;
    await page.locator('#save').click();
    const current = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
    const unit = current.armies.find(a => a.id === 'xiii');
    const market = current.markets.regions.galatia.goods.provisions;
    if (turn === 3) {
      assert.deepEqual([unit.region, unit.expedition.reason, unit.fieldRations, market.usedForMilitary], ['galatia', 'staging', 6000, 1]);
      await page.locator('#load').click();
    } else {
      assert.deepEqual([unit.move.to, unit.fieldRations, market.usedForMilitary], ['armenia', 12000, 2]);
      if (turn === 7) assert.equal(unit.provisions, 0);
    }
  }
  console.log('Funded replay: Galatia sold two separate monthly batches across a reload. All 12000 soldier-months remained until ordinary packs ran out.');
  await page.evaluate(async () => {
    const {newGame,startExpedition} = await import('/engine.js?v=world-main-merge-1');
    const {localEntity} = await import('/local-polities.js');
    const state = newGame('senate');state.wars = [];state.difficulty = 'expert';
    state.armies.find(unit => unit.id === 'viii').region = 'cisalpine';
    const depot = localEntity(state, 'massilia');
    depot.access.caesar = state.year * 12 + state.month + 20;
    depot.foothold = {owner: 'caesar', level: 1, stockFood: 4, project: null, shipments: []};
    if (!startExpedition(state, 'xiii', ['cisalpine','narbo','gaul'], 'caesar', {stagingStops: ['narbo'], stagingAutoLoad: ['narbo']}).ok) throw Error('AI forward depot route failed');
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  });
  await page.reload({waitUntil: 'domcontentloaded'});
  const forwardDepot = save => save.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === 'massilia').foothold;
  await page.locator('#advance').click();await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(forwardDepot(saved).stockFood, 4);
  assert.deepEqual(forwardDepot(saved).shipments.map(shipment => shipment.food), [4]);
  await page.locator('#advance').click();await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(forwardDepot(saved).stockFood, 8, 'the paid convoy arrived before the army');
  await page.locator('#advance').click();await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.armies.find(unit => unit.id === 'xiii').region, 'narbo');
  assert.equal(forwardDepot(saved).stockFood, 0, 'the arriving army consumed only stored food');
  await page.evaluate(async () => {
    const {newGame} = await import('/engine.js?v=world-main-merge-1');
    const {generateOpeningLocalPolities} = await import('/local-polities.js');
    const {proposeAgreement} = await import('/agreements.js?v=world-main-merge-1');
    const {observeControl} = await import('/control-intelligence.js?v=world-main-merge-1');
    const state = newGame('senate');state.wars = [];state.difficulty = 'expert';
    generateOpeningLocalPolities(state, 'expert', 3);
    const army = state.armies.find(unit => unit.id === 'xiii');army.region = 'galatia';army.move = null;army.provisions = 10;army.morale = 85;
    for (const [id, owner] of [['syria', 'senate'], ['anatolia', 'caesar']]) {
      const region = state.regions.find(place => place.id === id);
      region.owner = owner;region.legalSovereign = owner;region.administrativeStatus = 'integrated';
    }
    for (const [host, theaters] of [['senate', ['syria']], ['galatia', ['galatia']], ['armenia', ['armenia']], ['parthia', ['parthia', 'media']]]) {
      state.relations[['caesar', host].sort().join(':')] = 70;
      if (!proposeAgreement(state, 'caesar', host, 'military_access', {access: {permittedParty: 'caesar', permittedTerritories: theaters}}).ok) throw Error(`Supply corridor treaty failed: ${host}`);
    }
    for (const [theater, food] of [['galatia', 0], ['armenia', 8]]) {
      const site = state.regions.find(place => place.id === theater).localEntities.find(entity => entity.id === `generated:${theater}`);
      site.access.caesar = state.year * 12 + state.month + 20;
      site.foothold = {owner: 'caesar', level: 1, stockFood: food, project: null};
    }
    state.markets.regions.galatia.goods.provisions.stock = 0;
    army.expedition = {destination: 'parthia', nodes: ['anatolia', 'galatia', 'armenia', 'parthia'], nextIndex: 2,
      stagingStops: ['armenia'], stagingAutoLoad: ['armenia'], status: 'paused', reason: 'supply', started: {year: state.year, month: state.month}};
    state.regions.find(place => place.id === 'anatolia').administrativeStatus = 'occupied';
    state.wars = [['caesar', 'parthia']];observeControl(state);
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  });
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#advance').click();await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.armies.find(unit => unit.id === 'xiii').expeditionSupply.status, 'cut_off');
  assert.equal(saved.armies.find(unit => unit.id === 'xiii').expedition.status, 'paused');
  assert.equal(saved.armies.find(unit => unit.id === 'xiii').move, null);
  await page.evaluate(state => {
    state.regions.find(place => place.id === 'anatolia').administrativeStatus = 'integrated';
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
  }, saved);
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#advance').click();await page.locator('#save').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  const recovered = saved.armies.find(unit => unit.id === 'xiii');
  assert.equal(recovered.expedition.status, 'active');
  assert.equal(recovered.move?.to, 'armenia');
  assert.equal(saved.regions.find(place => place.id === 'galatia').owner, 'galatia');
  assert.equal(saved.regions.find(place => place.id === 'galatia').localEntities.find(entity => entity.id === 'generated:galatia').foothold.stockFood, 0);
  // A detached Parthian garrison has permission to stay in Shache. Its AI
  // must earn each intermediate permit and pay for the military shipments.
  await page.evaluate(async () => {
    const {newGame, tick} = await import('/engine.js?v=world-main-merge-1');
    const {configureStartingDifficulty} = await import('/difficulty.js?v=world-main-merge-1');
    const {proposeAgreement} = await import('/agreements.js?v=world-main-merge-1');
    const state = configureStartingDifficulty(newGame('senate',{eurasia:true,seed:49}), 'expert', false, {localSeed:49});
    for (const partner of ['shache','puli','yuezhi']) state.relations[['parthia',partner].sort().join(':')] = 26;
    const access = {permittedParty:'parthia',permittedTerritories:['shache']};
    if (!proposeAgreement(state,'parthia','shache','military_access',{access}).ok) throw Error('Host permit unavailable');
    Object.assign(state.armies.find(a=>a.id==='parthiaarmy'), {region:'shache',men:3000});
    Object.assign(state.factions.parthia, {food:130,treasury:160});
    for (let month=0; month<14; month++) tick(state);
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target:'atlas',state}));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  const readColumn = async () => {
    await page.locator('#save').click();
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
    const permits = state.world.agreementLetters.filter(l=>l.actor==='parthia' && l.type==='military_access');
    assert.deepEqual(permits.map(l=>[l.target,l.status,l.access.permittedTerritories]),
      [['puli','accepted',['puli']],['yuezhi','accepted',['bactra']]]);
    return state.armies.find(a=>a.id==='parthiaarmy');
  };
  const column = (await readColumn()).landSupplyCargo.shipments[0];
  assert.deepEqual(column.route,['merv','bactra','puli','shache']);
  assert.equal(column.leg,1);
  await page.locator('#load').click();
  await page.locator('#advance').click();
  const crossing = (await readColumn()).landSupplyCargo.shipments.find(c=>c.id===column.id);
  assert.equal(crossing.leg,2);
  await page.locator('#advance').click();
  const supplied = await readColumn();
  assert.equal(supplied.expeditionSupply.status,'land_supply');
  assert.ok(!supplied.landSupplyCargo.shipments.some(c=>c.id===column.id));
  console.log('Parthia obtained separate Puli and Bactra permits. Cargo continued across the pass after an atlas reload and supplied Shache.');
  // The first 69 turns use ordinary AI decisions, starting from a new
  // campaign. No army, treasury, local consent or treaty is pre-positioned.
  await page.evaluate(async()=>{
    const {newGame,tick}=await import('/engine.js?v=world-main-merge-1');
    const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
    const state=configureStartingDifficulty(newGame('senate',{eurasia:true,seed:230}),'expert',false,{localSeed:230});
    for(let t=1;t<=69;t++){
      tick(state,{autoplayPlayer:true});
      if(t===41||t===66){
        const request=state.world.agreementLetters.findLast(l=>l.actor==='shache'&&l.target==='puli'&&l.type==='military_access');
        if(request?.status!==(t===66?'accepted':'no_reply')||state.armies.some(a=>a.owner==='shache'&&a.expedition?.southernPost)!==(t===66))
          throw Error('Unexpected access reply or premature departure at month '+t);
      }
    }
    sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  });
  await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded',timeout:60000});
  const readCamp=async()=>{
    await page.locator('#save-slot').selectOption('1');
    await page.locator('#save').click();
    return page.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem('spqr-save-1'));
      const region=s.regions.find(r=>r.id==='puli');
      const site=region.localEntities.find(e=>e.id==='generated:puli');
      const unit=s.armies.find(a=>a.owner==='shache'&&a.expedition?.southernPost);
      return {host:region.owner,controller:site.controller,base:site.foothold,unit,month:s.month};
    });
  };
  const staged=await readCamp();
  assert.equal(staged.month,10);
  assert.ok(staged.base&&staged.unit,'Shache must have established a camp after renewed negotiations');
  assert.equal(staged.base.owner,'shache');
  assert.equal(staged.base.stockFood,0);
  assert.equal(staged.base.shipments[0].food,4);
  assert.deepEqual(staged.base.shipments[0].route,['shache','puli']);
  assert.deepEqual(staged.unit.expedition.nodes,['shache','puli']);
  await page.locator('#load').click();
  for(const [month,stock] of [[11,3],[12,2],[1,1],[2,0]]){
    await page.locator('#advance').click();
    const current=await readCamp();
    assert.equal(current.month,month);
    assert.equal(current.host,'puli');
    assert.equal(current.controller,'generated:puli');
    assert.equal(current.unit.men,1250);
    assert.equal(current.unit.expeditionSupply.status,'depot');
    assert.equal(current.base.stockFood,stock);
  }
  console.log('Shache secured independent access, built a Puli post and fed 1250 troops through February from four incoming paid rations across an atlas save and reload.');
  assert.deepEqual(errors, []);
  console.log('Map Lab saves AI priority cargo, finite depot food use, a two-leg player convoy, a stock-funded upgrade, an AI materials caravan, an earned hidden village depot, a paid 10-food AI departure load, a forward depot stocked before army arrival, and a cut-off eastern expedition that resumes only after its supply corridor is repaired.');
} finally { await browser.close(); }
