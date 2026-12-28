import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base = process.env.SPQR_TEST_URL || 'http://127.0.0.1:5173';
const browser = await chromium.launch({headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport: {width: 1500, height: 900}});
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  await page.addInitScript(() => localStorage.setItem('spqr-lang', 'en'));
  await page.goto(`${base}/`, {waitUntil: 'domcontentloaded'});
  const campaign = await page.evaluate(async () => {
    const [{newGame, tick, upgradeSave}, {configureStartingDifficulty}] = await Promise.all([
      import('/engine.js?v=world-main-merge-1'), import('/difficulty.js?v=world-main-merge-1')
    ]);
    let state = configureStartingDifficulty(newGame('caesar'), 'expert', false, {localSeed: 137});
    state.seed = 137;
    state.wars.push(['armenia', 'parthia']);
    const army = state.armies.find(unit => unit.id === 'armeniaarmy');
    army.men = 16000;
    army.provisions = 30;
    Object.assign(state.factions.armenia, {treasury: 1000, food: 500, stability: 80});
    for (let i = 0; i < 24; i++) {
      tick(state, {autoplayPlayer: true});
      if (i === 11) state = upgradeSave(structuredClone(state));
    }
    sessionStorage.setItem('spqr-view-handoff-v1', JSON.stringify({target: 'atlas', state}));
    return {year: state.year, month: state.month, status: state.regions.find(region => region.id === 'parthia').administrativeStatus};
  });
  assert.equal(campaign.status, 'administered');
  await page.goto(`${base}/map-lab/`, {waitUntil: 'domcontentloaded'});
  await page.locator('#map-mode').selectOption('political');
  await page.locator('#save').click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.year, campaign.year);
  assert.equal(saved.month, campaign.month);
  assert.equal(saved.regions.find(region => region.id === 'parthia').owner, 'armenia');
  assert.equal(saved.regions.find(region => region.id === 'parthia').legalSovereign, 'parthia');
  assert.equal(saved.regions.find(region => region.id === 'parthia').administrativeStatus, 'administered');
  assert.ok(saved.battles.some(battle => battle.region === 'parthia' && battle.attacker.owner === 'armenia'));
  for (const court of ['caesar', 'senate', 'armenia', 'parthia']) assert.ok(saved.world.multipolarPlans[court]);
  await page.locator('#load').click();
  assert.deepEqual(errors, []);
  console.log('A four-court AI war reached battle, occupation and administration; Map Lab loaded its political view and preserved the campaign save.');
} finally {
  await browser.close();
}
