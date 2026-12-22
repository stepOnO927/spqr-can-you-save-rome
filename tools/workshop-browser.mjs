import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

import {reserveFleet} from '../naval.js';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const {width,lang} of [{width:1440,lang:'en'},{width:390,lang:'zh'}]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(language=>localStorage.setItem('spqr-lang',language),lang);
  const s=newGrandGame('senate');
  s.wars=[];
  s.month=2;
  const recovered=process.env.SPQR_RECOVERED==='1';
  s.factions.parthia.treasury=recovered?60:50;
  if(recovered){
    const home=s.regions.find(r=>r.id==='parthia');
    home.tax+=400/home.loyalty;
  }
  const d=s.development.parthia;
  if(!d.knownMaterial.includes('craft-workshops'))d.knownMaterial.push('craft-workshops');
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'workshop.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  const click=sel=>page.locator(sel).evaluate(el=>el.click());
  const snapshot=async()=>{
    await click('#save');
    return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
  };
  if(process.env.SPQR_PORT_GUARD){
   const s=newGrandGame('senate');
   s.month=4;s.wars=[];
   s.armies=s.armies.filter(a=>a.owner!=='caesar');
   s.naval.fleets=s.naval.fleets.filter(f=>f.owner!=='caesar');
   for(const r of s.regions)if(r.owner==='caesar'&&r.macro==='cisalpine')r.owner='senate';
   for(const r of s.regions.filter(r=>r.owner==='caesar').slice(0,3))r.buildings.push('workshop');
   Object.assign(s.factions.caesar,{treasury:155,food:120,manpower:12000});

   await page.locator('#upload-save-file').setInputFiles({name:'guard.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
   await page.waitForFunction(()=>document.querySelector('#turn-date').textContent.match(/4\/49|4月/));
   await click('#advance');
   const first=await snapshot(),site=state=>state.regions.find(r=>r.id==='t040');
   assert.equal(site(first).construction?.buildingId,'granary');
   await click('#load');
   for(let i=0;i<7;i++)await click('#advance');
   const result=await snapshot();
   assert.equal(result.month,12);
   assert.equal(site(result).grainReserve,10);
   assert.ok(result.armies.some(a=>a.owner==='caesar'&&a.region==='t040'&&a.men===3000));
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   console.log({lang,width,month:result.month,stock:site(result).grainReserve,men:3000});
   await page.close();
   continue;
  }
  await click('#advance');
  const first=await snapshot();
  const site=first.regions.find(r=>r.owner==='parthia'&&r.construction?.buildingId==='workshop');
  assert.ok(site);
  await click('#load');
  for(let i=0;i<3;i++)await click('#advance');
  const last=await snapshot();
  assert.equal(last.month,6);
  assert.ok(last.regions.find(r=>r.id===site.id).buildings.includes('workshop'));
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  console.log({lang,width,recovered,site:site.id,month:last.month});
  const rebuilding=newGrandGame('senate');
  rebuilding.wars=[];
  rebuilding.month=3;
  rebuilding.factions.parthia.treasury=42;
  await page.locator('#upload-save-file').setInputFiles({name:'research.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rebuilding))});
  await page.waitForFunction(()=>!document.querySelector('#upload-save-file').value);
  await click('#advance');
  const paid=await snapshot();
  assert.equal(paid.development.parthia.research?.id,'craft-workshops');
  assert.equal(paid.factions.parthia.treasury,26);
  await click('#load');
  for(let i=0;i<3;i++)await click('#advance');
  const learned=await snapshot();
  assert.ok(learned.development.parthia.knownMaterial.includes('craft-workshops'));
  console.log({lang,learned:learned.month});
  // A wealthy but undefended court must pay for a supplied December levy.
  const guard=newGrandGame('parthia');
  guard.wars=[];
  guard.month=11;
  guard.factions.senate.treasury=600;
  guard.armies=guard.armies.filter(a=>a.owner!=='senate');
  await page.locator('#upload-save-file').setInputFiles({name:'peace.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(guard))});
  await page.waitForFunction(()=>!document.querySelector('#upload-save-file').value);
  await click('#advance');
  const december=await snapshot(),units=december.armies.filter(a=>a.owner==='senate');
  assert.equal(units.length,1);
  assert.equal(units[0].men,3000);
  await click('#load');
  await click('#advance');
  const january=await snapshot(),survivors=january.armies.filter(a=>a.owner==='senate');
  assert.equal(survivors.length,1);
  assert.equal(survivors[0].id,units[0].id);
  assert.equal(survivors[0].men,3000);
  assert.ok(survivors[0].operationalSupply>=.8);
  console.log({lang,base:units[0].region,men:survivors[0].men});
  const discharge=newGrandGame('caesar');
  discharge.wars=[];
  const cohort=discharge.armies.find(a=>a.owner==='caesar');
  cohort.men=3001;
  await page.locator('#upload-save-file').setInputFiles({name:'levies.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(discharge))});
  await page.waitForFunction(()=>!document.querySelector('#upload-save-file').value);
  await page.locator('[data-army="'+cohort.id+'"]').first().evaluate(element=>element.click());
  await click('#release-levies');
  const message=await page.locator('#release-feedback').innerText();
  assert.match(message,/1,501.*1,500.*1,125/s);
  assert.match(message,lang==='zh'?/征兵人力/:/return to manpower/);
  await click('#release-feedback button');
  const afterRelease=await snapshot();
  assert.equal(afterRelease.armies.find(a=>a.id===cohort.id).men,1500);
  assert.equal(afterRelease.factions.caesar.manpower,discharge.factions.caesar.manpower+1125);
  console.log({lang,returned:1125});
  // Replay the same quiet harbor and a known piracy emergency in the same client.
  for(const pressure of [0,38]){
    const coast=newGrandGame('parthia');
    coast.wars=[];
    coast.armies=coast.armies.filter(a=>a.owner!=='caesar');
    coast.naval.routes=[];
    coast.naval.pirates=[{zone:'adriatic',pressure}];
    coast.factions.caesar.treasury=240;
    const fleet=state=>state.naval.fleets.find(f=>f.id==='caesar-adriatic');
    assert.ok(reserveFleet(coast,'caesar',fleet(coast).id).ok);
    await page.locator('#upload-save-file').setInputFiles({name:'harbor.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(coast))});
    await page.waitForFunction(()=>!document.querySelector('#upload-save-file').value);
    assert.equal((await snapshot()).player,'parthia');
    await click('#advance');
    assert.equal(fleet(await snapshot()).mobilizing||0,pressure?2:0);
    await click('#load');
    await click('#advance');
    await click('#advance');
    const end=await snapshot(),ship=fleet(end);
    assert.equal(end.month,4);
    assert.equal(ship.reserve,!pressure);
    assert.equal(ship.order?.kind,pressure?'patrol':undefined);
    assert.deepEqual(errors,[]);
    assert.deepEqual(missing,[]);
    console.log({lang,width,pressure,reserve:ship.reserve,mission:ship.order?.kind});
    if(pressure){
      for(let i=0;i<2;i++)await click('#advance');
      const recall=fleet(await snapshot());
      assert.equal(recall.order?.kind,'return');
      assert.equal(recall.reserve,false);
      for(let i=0;i<2;i++)await click('#advance');
      const waiting=fleet(await snapshot());
      assert.equal(waiting.aiHarborWatch?.count,2);
      assert.equal(waiting.port,recall.order.targetPort);
      await click('#load');
      await click('#advance');
      const after=await snapshot();
      assert.equal(after.month,9);
      assert.ok(fleet(after).reserve);
      assert.equal(fleet(after).aiHarborWatch,undefined);
      assert.deepEqual(errors,[]);
      assert.deepEqual(missing,[]);
      console.log({lang,harbor:waiting.port,laidUp:after.month});
    }
  }
  await page.close();
 }
}finally{await browser.close()}
