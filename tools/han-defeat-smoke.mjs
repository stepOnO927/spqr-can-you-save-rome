import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-han-lang','en'));
 await page.goto(base+'/han/',{waitUntil:'domcontentloaded'});
 await page.locator('#factionSelect').selectOption('han');await page.locator('#begin').click();
 await page.locator('#save').click();
 await page.evaluate(()=>{const key='spqr-han-save-browser',s=JSON.parse(localStorage.getItem(key));s.armies=s.armies.filter(a=>a.owner!=='han');s.wars=[['han','zhizhi']];localStorage.setItem(key,JSON.stringify(s))});
 await page.locator('#load').click();
 await page.locator('#advance').click();assert.match(await page.locator('#chronicle').innerText(),/No field army remains/);
 for(let i=0;i<5;i++)await page.locator('#advance').click();
 assert.match(await page.locator('.campaign-defeat').innerText(),/Campaign lost/);
 assert.match(await page.locator('.campaign-defeat').innerText(),/Six wartime months/);
 assert.equal(await page.locator('#advance').isDisabled(),true);
 const date=await page.locator('#campaignTitle').innerText();
 await page.locator('#save').click();await page.reload({waitUntil:'domcontentloaded'});await page.locator('#load').click();
 assert.equal(await page.locator('#campaignTitle').innerText(),date);
 assert.equal(await page.locator('#advance').isDisabled(),true);
 await page.locator('#lang').click();assert.match(await page.locator('.campaign-defeat').innerText(),/战役失败/);
 await page.locator('#restart').click();await page.locator('#factionSelect').selectOption('han');await page.locator('#begin').click();await page.locator('#save').click();
 await page.evaluate(()=>{const key='spqr-han-save-browser',s=JSON.parse(localStorage.getItem(key));s.armies=s.armies.filter(a=>!(a.owner==='han'&&a.region==='dunhuang'));const invader=s.armies.find(a=>a.owner==='zhizhi');invader.region='dunhuang';invader.move=null;s.regions.find(r=>r.id==='dunhuang').fort=0;s.wars=[['han','zhizhi']];localStorage.setItem(key,JSON.stringify(s))});
 await page.locator('#load').click();await page.locator('#advance').click();
 assert.match(await page.locator('.territory-alert').innerText(),/失地警报/);
 await page.locator('#lang').click();assert.match(await page.locator('.territory-alert').innerText(),/Territory lost/);
 assert.equal(await page.locator('#advance').isDisabled(),false);

 // A corrupted save can pass JSON parsing and only fail deeper diagnostics.
 // Keep the current real campaign playable even when the candidate is a different nation.
 const beforeInvalid=await page.locator('#campaignTitle').innerText();
 await page.locator('#save').click();
 await page.evaluate(()=>{
  const key='spqr-han-save-browser',s=JSON.parse(localStorage.getItem(key));
  s.player='zhizhi';s.regions.push(structuredClone(s.regions[0]));
  localStorage.setItem(key,JSON.stringify(s));
 });
 await page.locator('#load').click();
 assert.match(await page.locator('#message').innerText(),/current campaign was preserved/);
 assert.equal(await page.locator('#campaignTitle').innerText(),beforeInvalid);
 await page.locator('#advance').click();await page.locator('#save').click();
 const recovered=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-han-save-browser')));
 assert.equal(recovered.player,'han');
 assert.equal(new Set(recovered.regions.map(r=>r.id)).size,recovered.regions.length);
 // Resolve the three-court scenario through the real monthly action and inspect its saved Chronicle.
 await page.evaluate(async()=>{
  const {newHanGame}=await import('/han/engine.js?v=world-main-merge-1');
  const s=newHanGame('han',{seed:123});
  s.armies=['han','huhanye','zhizhi'].map((owner,i)=>({
   ...structuredClone(s.armies.find(a=>a.owner===owner)),
   id:'audit-'+owner,region:'changan',men:i?25000:1500,morale:80,supply:100,move:null,forming:0
  }));
  s.wars=[['han','huhanye'],['han','zhizhi']];
  localStorage.setItem('spqr-han-save-browser',JSON.stringify(s));
 });
 await page.locator('#load').click();await page.locator('#advance').click();await page.locator('#save').click();
 const battle=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-han-save-browser')));
 const engagements=battle.log.filter(e=>e.kind==='war'&&e.region==='changan'&&e.parties?.includes('han'));
 assert.equal(engagements.length,1);
 assert.notEqual(battle.armies.find(a=>a.id==='audit-han')?.region,'changan');

 // A frontier court losing its last territory can still negotiate or
 // rechallenge the occupying army after the save crosses a browser reload.
 await page.evaluate(async()=>{
  const {newHanGame}=await import('/han/engine.js?v=world-main-merge-1');
  const s=newHanGame('shanshan',{seed:25});
  const court=s.armies.find(a=>a.owner==='shanshan');court.region='dunhuang';court.men=4000;
  const invader=s.armies.find(a=>a.owner==='zhizhi');invader.region='shanshan';invader.move=null;
  s.regions.find(r=>r.id==='shanshan').fort=0;s.wars=[['shanshan','zhizhi']];
  localStorage.setItem('spqr-han-save-browser',JSON.stringify(s));
 });
 await page.locator('#load').click();await page.locator('#advance').click();
 assert.match(await page.locator('.territory-alert').innerText(),/Shanshan/);
 assert.equal(await page.locator('#advance').isDisabled(),false);
 await page.locator('#save').click();await page.reload({waitUntil:'domcontentloaded'});await page.locator('#load').click();
 await page.locator('#han-whatnow').click();
 await page.locator('article').filter({hasText:'Seek peace in exile'}).getByRole('button').click();
 assert.equal(await page.locator('#han-target').inputValue(),'zhizhi');
 assert.equal(await page.locator('#han-type').inputValue(),'peace');
 await page.locator('#han-experience-done').click();
 await page.locator('#overview [data-select-army]').first().click();
 await page.locator('#map .seat-g[data-region="shanshan"] .seat').click();
 await page.locator('#han-confirm-march').click();
 assert.match(await page.locator('#message').innerText(),/March ordered/);
 await page.locator('#save').click();
 const exile=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-han-save-browser')));
 assert.ok(exile.wars.some(w=>w.includes('shanshan')&&w.includes('zhizhi')));
 assert.equal(exile.armies.find(a=>a.owner==='shanshan').move.to,'shanshan');
 assert.deepEqual(errors,[]);
 console.log('Han defeat browser smoke passed: campaign settlement, save/load, bilingual loss alerts, diplomacy and counterattack in exile.');
}finally{await browser.close()}
