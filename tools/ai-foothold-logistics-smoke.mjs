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
  assert.deepEqual(errors, []);
  console.log('A live Map Lab turn saves AI priority convoy and finite depot food consumed by its field army.');
} finally { await browser.close(); }
