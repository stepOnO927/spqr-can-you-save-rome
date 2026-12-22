import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-han-lang','en'));
 for(const [player,neighbor] of [['han','shanshan'],['kangju','sogd_samarkand']]){
  await page.goto(base+'/han/',{waitUntil:'domcontentloaded'});
  await page.locator('#factionSelect').selectOption(player);
  await page.locator('#begin').click();
  if(player==='han'){
   assert.equal(await page.locator('#map .seat-g[data-region="jushi"]').count(),0);
   assert.match(await page.locator('#map .seat-g[data-region="kangju"] .region-label').textContent(),/Kangju/);
   await page.locator('#map path.territory[data-region="jushi"]').dispatchEvent('click');
   assert.match(await page.locator('#inspector').innerText(),/Controller\s+Not surveyed/);
   assert.equal(await page.locator('.han-frontier-contact').count(),0);
  }
  await page.locator(`#map path.territory[data-region="${neighbor}"]`).dispatchEvent('click');
  const contact=page.locator(`.han-frontier-contact[data-contact="${neighbor}"]`);
  assert.match(await page.locator('#inspector').innerText(),/Population\s+Not surveyed/);
  assert.match(await page.locator('#inspector').innerText(),/Foreign census, depots, tax rolls and defenses have not been surveyed/);
  assert.match(await contact.innerText(),/Leader: .*fictional character/);
  assert.equal(await contact.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0),true);
  await contact.locator('#caravan').click();
  assert.match(await page.locator('#message').innerText(),/Proposal accepted/);
  await page.locator('#protection').click();
  assert.match(await page.locator('#message').innerText(),player==='han'?/Proposal accepted/:/Proposal rejected/);
  await page.locator('#save').click();
  const before=JSON.parse(await page.evaluate(()=>localStorage.getItem('spqr-han-save-browser')));
  assert.ok(before.treaties.some(t=>t.type==='caravan'&&t.parties.includes(neighbor)));
  assert.equal(before.treaties.some(t=>t.type==='protection'&&t.parties.includes(neighbor)),player==='han');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#load').click();
  await page.locator(`#map path.territory[data-region="${neighbor}"]`).dispatchEvent('click');
  assert.match(await page.locator('.han-frontier-contact').innerText(),/Leader:/);
  await page.locator('#lang').click();
  assert.match(await page.locator('.han-frontier-contact').innerText(),/联系地方政权/);
  assert.match(await page.locator('.han-frontier-contact').innerText(),/提议保护/);
  assert.match(await page.locator('#inspector').innerText(),/户口、粮站、税籍与城防尚未调查/);
  if(player==='han'){
   await page.locator('#lang').click();
   await page.locator('#map path.territory[data-region="jushi"]').dispatchEvent('click');
   assert.equal(await page.locator('.han-discovery').getAttribute('data-discovery'),'unknown');
   await page.locator('#han-send-envoy').click();
   assert.match(await page.locator('#message').innerText(),/Civilian envoy sent/);
   await page.locator('#save').click();
   const journey=JSON.parse(await page.evaluate(()=>localStorage.getItem('spqr-han-save-browser')));
   assert.equal(journey.discovery.missions.length,1);
   assert.ok(journey.discovery.missions[0].cost>0);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#load').click();
   await page.locator('#map path.territory[data-region="jushi"]').dispatchEvent('click');
   assert.match(await page.locator('.han-discovery').innerText(),/Envoy on the road/);
   for(let month=0;month<journey.discovery.missions[0].remaining;month++)await page.locator('#advance').click();
   assert.equal(await page.locator('.han-discovery').getAttribute('data-discovery'),'geographic');
   assert.equal(await page.locator('#map .seat-g[data-region="jushi"]').count(),0);
   assert.match(await page.locator('#inspector').innerText(),/Controller\s+Not surveyed/);
  }
 }
 assert.deepEqual(errors,[]);
 console.log('Han and Central Asian frontier contacts passed: ruler, diplomacy, paid gradual discovery, save/load and bilingual controls.');
}finally{await browser.close()}
