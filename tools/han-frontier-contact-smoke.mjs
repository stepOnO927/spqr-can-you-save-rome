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
  if(player==='kangju'){
   assert.match(await contact.locator('.han-passage-status').innerText(),/No military passage/);
   assert.equal(await contact.locator('#military_access').isEnabled(),true);
  }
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
  if(player==='kangju'){
   const destination=page.locator('#map path.territory[data-region="sogd_samarkand"]');
   const preview=async()=>{
    await page.locator('#overview [data-select-army]').first().click();
    await destination.dispatchEvent('click');
    await page.locator('#han-confirm-march').waitFor();
   };
   assert.match(await contact.innerText(),/无军事通行权/);
   await contact.locator('#military_access').click();
   assert.match(await page.locator('#message').innerText(),/已拒绝/);
   await preview();
   assert.match(await page.locator('.han-passage-warning').innerText(),/商贸协议不能用于行军/);
   await page.locator('#han-confirm-march').click();
   assert.match(await page.locator('#message').innerText(),/尚无通行权/);
   // Load the same commercial save with a more receptive host. A high
   // relation alone still does not authorize a march.
   await page.evaluate(async saved=>{
    const {setRelation}=await import('/han/frontier.js?v=world-main-merge-1');
    setRelation(saved,'kangju','sogd_samarkand',80);
    localStorage.setItem('spqr-han-save-browser',JSON.stringify(saved));
   },before);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#load').click();
   await destination.dispatchEvent('click');
   assert.match(await contact.innerText(),/No military passage/);
   await contact.locator('#military_access').click();
   assert.match(await contact.innerText(),/12 months left/);
   await preview();
   assert.equal(await page.locator('.han-passage-warning').count(),0);
   await page.locator('#han-confirm-march').click();
   await page.locator('#save').click();
   const authorized=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-han-save-browser')));
   const permit=authorized.treaties.find(t=>t.type==='military_access');
   assert.deepEqual(permit.parties,[player,neighbor]);
   assert.equal(permit.expiresAt-permit.since,12);
   assert.ok(authorized.armies.some(a=>a.owner===player&&a.region==='kangju'&&a.move?.to===neighbor));
   const column=authorized.armies.find(a=>a.owner===player&&a.move?.to===neighbor);
   for(let i=0;i<column.move.months;i++)await page.locator('#advance').click();
   await page.locator(`#overview [data-select-army="${column.id}"]`).click();
   assert.match(await page.locator('#inspector').innerText(),/Local stock\s+unknown/);
   assert.ok(await page.locator('#load-rations').isDisabled());
   await page.locator('#han-inspect-supply').click();
   assert.match(await page.locator('#message').innerText(),/local limit \?/);
   console.log('Kangju: trade-only march blocked, refusal and separate timed military transit verified in the map and save. Foreign depot stays private.');
  }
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
 // A real multi-road decision via the map, then a reload at the first stop.
 await page.goto(base+'/han/',{waitUntil:'domcontentloaded'});
 await page.locator('#factionSelect').selectOption('han');
 await page.locator('#begin').click();
 await page.locator('#save').click();
 const snapshot=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-han-save-browser')));
 const start=await snapshot(),a=start.armies.find(x=>x.owner==='han'&&x.region==='changan');
 const choose=async()=>{
  await page.locator(`#overview [data-select-army="${a.id}"]`).click();
  await page.locator('#map path.territory[data-region="henan"]').dispatchEvent('click');
 };
 await choose();
 assert.equal(await page.locator('[data-han-route]').count(),3);
 await page.locator('[data-han-route="1"]').click();
 assert.equal(await page.locator('[data-han-route="1"]').getAttribute('aria-pressed'),'true');
 const next=await page.locator('#han-confirm-march').innerText();
 const waypoint=start.regions.find(r=>['hedong','hongnong'].includes(r.id)&&next.includes(r.name[0]));
 assert.ok(waypoint,next);
 await page.locator('#han-confirm-march').click();
 await page.locator('#save').click();
 const order=(await snapshot()).armies.find(x=>x.id===a.id);
 assert.equal(order.region,'changan');assert.equal(order.move.to,waypoint.id);
 for(let i=0;i<order.move.months;i++)await page.locator('#advance').click();
 await page.locator('#save').click();
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#load').click();
 await choose();
 assert.match(await page.locator('#han-confirm-march').innerText(),/Henan/);
 await page.locator('#han-confirm-march').click();
 await page.locator('#save').click();
 const final=(await snapshot()).armies.find(x=>x.id===a.id);
 assert.equal(final.region,waypoint.id);assert.equal(final.move.to,'henan');
 console.log('Han route comparison, alternate first order, intermediate save, reload and next adjacent order passed.');
 assert.deepEqual(errors,[]);
 console.log('Han and Central Asian frontier contacts passed: ruler, diplomacy, paid gradual discovery, save/load and bilingual controls.');
}finally{await browser.close()}
