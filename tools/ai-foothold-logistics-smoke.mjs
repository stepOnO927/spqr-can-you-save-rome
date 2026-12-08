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
  assert.deepEqual(errors, []);
  console.log('Map Lab saves AI priority cargo, finite depot food use, a two-leg player convoy, a stock-funded upgrade, an AI materials caravan and an earned generated-village depot without leaking it to the Senate view.');
} finally { await browser.close(); }
