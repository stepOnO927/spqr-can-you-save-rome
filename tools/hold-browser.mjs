import {blockadeOpening} from './blockade-opening.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {advanceNaval} from '../naval.js';
import {newGrandGame,removeIdea} from '../engine.js';



const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const {width,lang} of [{width:1440,lang:'en'},{width:390,lang:'zh'}]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.setDefaultTimeout(90000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(language=>localStorage.setItem('spqr-lang',language),lang);
  const s=process.env.SPQR_BLOCKADE_PAIR?blockadeOpening(29,true):newGrandGame('senate');
  if(process.env.SPQR_SLOT_REPAIR){
  const d=s.development.senate;
  d.knownIdeas.push('legion-training','frontier-defense');
  d.slots.military=['legion-training','legion-training'];
  d.slots.culture=['legion-training'];
  d.expansion={category:'retired',remaining:1};
  d.adoption={category:'culture',slot:0,remaining:1,ideaId:'frontier-defense',old:null};
  }else if(process.env.SPQR_CAPTURE){
   const guard=s.armies.find(a=>a.id==='viii');
   guard.region='t005';guard.men=4000;guard.siege={region:'t005',remaining:1};
   s.regions.find(r=>r.id==='t005').owner='senate';
   s.factions.caesar.manpower=0;
  }else if(process.env.SPQR_FOG){
   const scout=s.naval.fleets.find(f=>f.id==='senate-adriatic');
   scout.ships={light:3};scout.sailors=240;
   s.naval.fleets.find(f=>f.id==='caesar-adriatic').port=null;
   s.seed=1;
   const d=s.development.senate;
   d.knownIdeas.push('maritime-intelligence');d.slots.diplomacy[0]='maritime-intelligence';
  }else if(process.env.SPQR_EXCHANGE){
   s.wars=[];s.naval.pirates=[];
   s.naval.routes=s.naval.routes.filter(r=>r.id==='african-oil');
   s.naval.fleets=s.naval.fleets.filter(f=>f.id==='market-africa');
   const d=s.development.senate;
   d.knownIdeas.push('maritime-cultural-exchange');
   d.slots.culture[0]='maritime-cultural-exchange';
   advanceNaval(s);
   assert.equal(s.naval.routes[0].lastExchangeCargoUse?.buyer,'senate');
   assert.equal(removeIdea(s,'senate','culture').months,2);
  }else if(!process.env.SPQR_BLOCKADE_PAIR){
   const attackers=s.armies.find(a=>a.id==='xiii'),guards=s.armies.find(a=>a.id==='italy');
   attackers.men=9000;
   guards.men=6000;
   guards.stance='hold';
   guards.prepared=2;
   attackers.move={to:guards.region,remaining:1,sea:false};
  }
  const opening=newGrandGame('parthia');opening.seed=29;
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'guard.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(process.env.SPQR_RALLY?opening:s))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  const click=sel=>page.locator(sel).evaluate(el=>el.click());
  if(process.env.SPQR_SLOT_REPAIR){
   const inspect=async()=>{
    await click('#save');
    const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
    const d=state.development.senate;
    assert.deepEqual(d.slots.military,['legion-training',null]);
    assert.deepEqual(d.slots.culture,[null]);
    assert.equal(d.adoption,null);
    assert.equal(d.expansion,null);
    assert.equal(state.log.filter(row=>row.en.includes('Save recovery')).length,1);
    return state;
   };
   const first=await inspect();
   await click('#load');await click('#advance');
   const second=await inspect();
   assert.equal(second.month,first.month+1);
   if(width<=700)await page.locator('#mobile-menu').click();
   await page.locator('#development').click();
   await page.locator('[data-dev-page="ideas"]').click();
   await page.locator('[data-remove-idea="military"][data-slot="0"]').waitFor();
   assert.equal(await page.locator('[data-remove-idea="military"]').count(),1);
   assert.equal(await page.locator('[data-remove-idea="culture"]').count(),0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   console.log({lang,width,oneActive:true,advanced:second.month});
   await page.close();
   continue;
  }
  if(process.env.SPQR_CAPTURE){
   const inspect=async()=>{
    await click('#advance');await click('#save');
    return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
   };
   const first=await inspect(),guard=first.armies.find(a=>a.id==='viii');
   assert.equal(first.regions.find(r=>r.id==='t005').owner,'caesar');
   assert.equal(guard.lastSiegeCapture.regionId,'t005');
   assert.equal(guard.stance,'hold');assert.ok(!guard.move);
   assert.equal(guard.prepared,0);
   const lead=first.armies.find(a=>a.id==='xiii');
   assert.equal(lead.move.to,'italiaN');assert.ok(!lead.coordinated);
   await click('#load');
   const next=await inspect();
   assert.equal(next.armies.find(a=>a.id==='viii').move?.to,'italiaN');
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   console.log({lang,width,capture:guard.region,held:true,marchAfterReload:true});
   await page.close();
   continue;
  }
  if(process.env.SPQR_BLOCKADE_PAIR){
   for(let month=1;month<=3;month++){
    await click('#advance');
    await click('#save');
    const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
    const defense=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
    assert.equal(defense.port,'cisalpine');
    for(const id of ['senate-adriatic','second-squadron']){
     const r=state.naval.intel.caesar[id];
     assert.equal(r.source,'harbor');
     assert.equal(r.month,state.month);
    }
    if(month===1)await click('#load');
    console.log({lang,width,month,defense: defense.port});
   }
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   await page.close();
   continue;
  }
  if(process.env.SPQR_FOG){
   await click('#naval');
   await page.locator('[data-order-kind="senate-adriatic"]').selectOption('recon');
   await page.locator('[data-order-target="senate-adriatic"]').selectOption('adriatic');
   await click('[data-order="senate-adriatic"]');
   await click('#advance');
   await click('#save');await click('#load');
   await click('#naval');
   await click('[data-naval-tab="intelligence"]');
   const panel=page.locator('.naval-content').last();
   await panel.waitFor({state:'visible',timeout:12000});
   const message=await panel.innerText();
   assert.match(message,lang==='zh'?/估计船数 4–6.*估计战船 4–6.*可信度 高/:/Estimated ships 4–6.*Estimated warships 4–6.*Confidence High/);
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   console.log({lang,width,report:message.slice(0,170)});
   await page.close();
   continue;
  }
  if(process.env.SPQR_EXCHANGE){
   const check=async pending=>{
    await click('#resources-help');
    const panel=page.locator('.national-budget').last();
    await panel.waitFor({state:'visible',timeout:12000});
    if(pending)assert.match(await panel.innerText(),lang==='zh'?/海上文化交流.*−1/:/Maritime Cultural Exchange.*−1/);
    else assert.equal(await panel.locator('[data-exchange-due]').count(),0);
   };
   await check(true);
   await click('#advance');
   await click('#save');await click('#load');
   await check(true);
   await click('#advance');
   await check(false);
   await click('#save');
   const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
   assert.equal(state.month,3);
   assert.equal(state.factions.senate.stability,56);
   assert.ok(!state.development.senate.slots.culture.includes('maritime-cultural-exchange'));
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   console.log({lang,width,stability:state.factions.senate.stability});
   await page.close();
   continue;
  }
  if(process.env.SPQR_RALLY){
   const inspect=async(expectedRome)=>{
    await click('#save');
    const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
    assert.equal(state.player,'parthia');
    if(expectedRome)assert.equal(state.regions.find(r=>r.id==='roma').owner,expectedRome);
    return state.armies.find(a=>a.id==='xiii');
   };
   for(let i=0;i<4;i++)await click('#advance');
   const pending=await inspect();
   assert.equal(pending.reconPending?.kind,'reinforce');
   assert.equal(pending.aiRally?.home,'cisalpine');
   await click('#load');
   await click('#advance');
   const joined=await inspect();
   assert.equal(joined.men,pending.men+3000);
   assert.equal(joined.prepared,1);
   await click('#advance');
   const defended=await inspect();
   assert.equal(defended.region,'cisalpine');
   assert.ok(defended.men<joined.men);
   if(process.env.SPQR_APPROACH){
    for(let i=7;i<=25;i++){
     await click('#advance');
     if(![12,17,20,21,22,23,25].includes(i))continue;
     const unit=await inspect(i===25?'caesar':i===23?'senate':null);
     if(i===12||i===21)await click('#load');
     if(i===17)assert.equal(unit.move?.to,'t014');
     if(i===20||i===21)assert.equal(unit.reconPending?.regionId,'roma');
     if(i===22)assert.equal(unit.move?.to,'roma');
     if(i===23)assert.equal(unit.region,'roma');
     console.log(lang,i,unit.region,unit.move?.to,unit.reconPending?.kind);
    }
   }

   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   console.log({lang,width,men:[pending.men,joined.men,defended.men]});
   await page.close();
   continue;
  }
  await click('#advance');
  await click('#save');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
  const retreated=saved.armies.find(a=>a.id==='italy');
  assert.notEqual(retreated.region,s.armies.find(a=>a.id==='italy').region);
  assert.equal(retreated.prepared,0);
  assert.deepEqual(saved.battles[0].defender.preparationPercent,[18]);
  await click('#load');
  await click('#recent-battle');
  const review=page.locator('.after-action');
  assert.match(await review.innerText(),lang==='zh'?/阵地准备.*\+18%/:/Prepared positions.*\+18%/);
  const road=newGrandGame('senate');
  road.reconSeed=1;
  const column=road.armies.find(a=>a.id==='xiii');
  column.men=12347;
  column.move={to:'italiaN',remaining:3,sea:false};
  await page.locator('#upload-save-file').setInputFiles({name:'road.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(road))});
  await page.waitForFunction(()=>!document.querySelector('#upload-save-file').value);
  const inspect=async()=>{
   await page.locator('[data-army="italy"]').first().evaluate(el=>el.click());
   await page.locator('#lab-orders select').selectOption('cisalpine');
  };
  await inspect();
  await click('#lab-orders button');
  await click('#screen-scouts');
  await click('#save');
  await click('#load');
  await click('#advance');
  await click('#save');
  await click('#load');
  await inspect();
  const intel=await page.locator('.recon-actions').innerText();
  const warning=lang==='zh'?/疑似行军迹象/:/possible column/;
  assert.match(intel,warning);
  assert.doesNotMatch(intel,/12,?347/);
  assert.match(intel,lang==='zh'?/观察 公元前49年1月/:/Observed 1\/49 BCE/);
  await click('#lab-orders button');
  assert.match(await page.locator('.prebattle-intel').innerText(),warning);
  console.log({lang,width,warning:true});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  console.log({lang,width,retreat:retreated.region,prepared:retreated.prepared});
  await page.close();
 }
}finally{await browser.close()}
