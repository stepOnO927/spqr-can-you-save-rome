import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport:{width:1600,height:1000}}), errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  await page.addInitScript(() => localStorage.setItem('spqr-lang','zh'));
  await page.goto('http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'});
  const created = await page.evaluate(async () => {
    const {newGame} = await import('/engine.js?v=world-main-merge-1');
    const {proposeAgreement} = await import('/agreements.js?v=world-main-merge-1');
    const s = newGame('caesar');
    s.relations['caesar:egypt'] = 70;
    s.armies.find(a => a.owner === 'caesar').region = 'egypt';
    const result = proposeAgreement(s,'caesar','egypt','puppet_government');
    if (result.ok) sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
    return result.ok;
  });
  assert.equal(created,true);
  await page.reload();
  await page.locator('[data-tab="government"]').click();
  assert.match(await page.locator('#agreement-type option[value="puppet_government"]').innerText(),/傀儡政权/);
  await page.locator('#agreement-type').selectOption('puppet_government');
  assert.match(await page.locator('#agreement-guide').innerText(),/驻扎至少500人/);
  assert.match(await page.locator('#app').innerText(),/傀儡政权/);
  assert.match(await page.locator('#app').innerText(),/在任统治者/);
  assert.equal(await page.locator('[data-subject-aid="egypt"]').count(),0);
  await page.locator('#new').click();
  await page.locator('[data-slot="save"]').click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.agreements.find(t => t.type === 'puppet_government').terms.subject.rulerId,'cleopatra');
  await page.locator('#new').click();
  await page.locator('[data-slot="load"]').click();
  await page.locator('[data-tab="government"]').click();
  assert.match(await page.locator('#app').innerText(),/傀儡政权/);
  await page.locator('#open-intelligence').click();
  await page.waitForURL('**/map-lab/');
  await page.locator('#map-mode').selectOption('suzerainty');
  assert.equal(await page.locator('#map-mode').inputValue(),'suzerainty');
  assert.match(await page.locator('#map-mode-note').innerText(),/浅金色为已知的间接附属国/);
  await page.locator('#return-campaign').click();
  await page.waitForURL('http://127.0.0.1:5173/');
  await page.locator('[data-tab="government"]').click();
  assert.match(await page.locator('#app').innerText(),/傀儡政权/);
  assert.deepEqual(errors,[]);
  console.log('Puppet court: saved ruler and terms survive campaign, atlas suzerainty map and return.');
} finally { await browser.close(); }
