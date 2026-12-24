import {newGrandGame} from '../engine.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','naval-route-intel');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(process.env.SPQR_PREVIEW_URL||'http://spqr.test/'))missing.push(response.url())});
try{
 if(process.argv.includes('--pending-fonts'))await page.route('https://fonts.googleapis.com/**',()=>{});
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const s=newGrandGame('senate');s.month=6;
 const r={owner:'caesar',zone:'adriatic',year:s.year,month:6,source:'recon',range:[7,9],warshipRange:[4,6],confidence:'high'};
 s.naval.intel.senate={
  'caesar-adriatic':r,second:{...r,source:'harbor',range:[1,6],warshipRange:[0,3],confidence:'low'},
  old:{...r,month:3},expiring:{...r,month:4},distant:{...r,zone:'western',month:5},partial:{owner:'egypt',zone:'alexandrian',year:s.year,month:6,source:'sighting',confidence:'low'}
 };
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(new URL('/map-lab/',process.env.SPQR_PREVIEW_URL||'http://spqr.test/').href,{waitUntil:'domcontentloaded',timeout:65000});
 await page.locator('#upload-save-file').setInputFiles({name:'contacts.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 for(const lang of ['en','zh']){
  if(lang==='zh'){
   await page.locator('#language').click();
   await page.setViewportSize({width:390,height:844});
  }
  if(!await page.locator('[data-naval-tab="fleets"]').isVisible())await page.locator('#naval').click();
  await page.locator('[data-naval-tab="fleets"]').click();
  const kind=page.locator('[data-order-kind="senate-adriatic"]');
  await kind.selectOption('pursue');
  const targets=page.locator('[data-order-target="senate-adriatic"]');
  assert.equal(await targets.locator('option[value="old"]').count(),0);
  assert.equal(await targets.locator('option[value="expiring"]').count(),0);
  await targets.selectOption('distant');
  assert.match(await page.locator('[data-sea-risk="senate-adriatic"]').innerText(),lang==='zh'?/抵达前失效/:/expire before arrival/);
  const travel=await page.locator('[data-sea-risk="senate-adriatic"]').innerText();
  assert.match(travel,lang==='zh'?/航程 4 个月，追击时限还剩 1 个月。第1月末 爱奥尼亚海/:/Travel 4 months · 1 month left to pursue. Month 1 end · Ionian Sea/);
  assert.doesNotMatch(travel,/Month 2 end|第2月末/);
  await targets.selectOption('caesar-adriatic');
  const note=page.locator('[data-sea-risk="senate-adriatic"]');
  assert.match(await note.innerText(),lang==='zh'?/2支舰队合计.*8–15.*4–9[\s\S]*已过追击时限/:/2 fleets combined.*8–15.*4–9[\s\S]*pursuit expired/);
  if(!process.argv.includes('--no-images'))await note.screenshot({path:resolve(output,lang+'.png')});
  await page.locator('[data-naval-tab="intelligence"]').click();
  assert.match(await page.locator('.naval-content').innerText(),lang==='zh'?/估计船数 未知/:/Estimated ships unknown/);
 }
 await page.setViewportSize({width:1440,height:900});
 await page.locator('[data-naval-tab="fleets"]').click();
 await page.locator('[data-order-kind="senate-adriatic"]').selectOption('pursue');
 await page.locator('[data-order-target="senate-adriatic"]').selectOption('distant');
 await page.locator('[data-order="senate-adriatic"]').click();
 const readFleet=async()=>{
  await page.locator('#save').click();
  return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).naval.fleets.find(f=>f.id==='senate-adriatic'));
 };
 assert.equal((await readFleet()).order.reportId,'distant');
 await page.locator('#advance').click();
 const first=await readFleet();
 assert.equal(first.zone,'ionian');
 assert.deepEqual(first.order.path,['sicilian','african','western']);
 await page.locator('#load').click();
 await page.locator('#advance').click();
 const expired=await readFleet();
 assert.equal(expired.zone,'ionian');
 assert.equal(expired.order,null);
 console.log('Pursuit stopped in the Ionian Sea after a reload and expiry.');
 // Give Caesar the same opening budget and light squadron in each case.
 // Only the unobserved position of the Senate's squadron changes.
 for(const actual of ['adriatic','tyrrhenian']){
  const campaign=newGrandGame('senate');campaign.seed=1;campaign.factions.caesar.treasury=250;
  Object.assign(campaign.naval.fleets.find(f=>f.id==='senate-adriatic'),{zone:actual,port:null});
  for(const p of campaign.naval.pirates)p.pressure=0;
  await page.locator('#upload-save-file').setInputFiles({name:'coast.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(campaign))});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1'))?.month===1);
  const next=async()=>{
   await page.locator('#advance').click();
   await page.locator('#save').click();
   return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).naval.fleets.find(f=>f.id==='caesar-adriatic'));
  };
  const sortie=await next();
  assert.equal(sortie.order.kind,'recon');
  assert.equal(sortie.order.target,'adriatic');
  await page.locator('#load').click();
  const decision=await next();
  assert.equal(decision.lastSweep.zone,'adriatic');
  assert.equal(decision.order.kind,actual==='adriatic'?'intercept':'blockade');
  console.log(actual,sortie.order.kind,decision.order.kind);
 }
 // A solvent squadron needs a reachable task before paying for a refit.
 for(const foe of ['parthia','senate']){
  let campaign=newGrandGame('senate');
  campaign.seed=1;
  campaign.wars=[['caesar',foe]];
  campaign.factions.caesar.treasury=200;
  campaign.armies=campaign.armies.filter(a=>a.owner!=='caesar'||a.id==='xiii');
  campaign.armies.find(a=>a.owner==='caesar').men=1200;campaign.naval.routes=[];
  campaign.naval.pirates=[];
  const fleet=campaign.naval.fleets.find(f=>f.id==='caesar-adriatic');
  campaign.naval.fleets=[fleet];
  Object.assign(fleet,{reserve:true,ships:{trireme:1,light:2}});
  await page.locator('#upload-save-file').setInputFiles({name:'reserve.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(campaign))});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1'))?.month===1);
  for(let month=1;month<=3;month++){
   await page.locator('#advance').click();
   await page.locator('#save').click();
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
   assert.equal(saved.month,month+1);
   const ship=saved.naval.fleets.find(f=>f.id===fleet.id);
   assert.equal(ship.mobilizing||0,foe==='senate'?3-month:0);
   assert.equal(ship.reserve,foe!=='senate'||month<3);
   assert.equal(ship.order?.kind,foe==='senate'&&month===3?'recon':undefined);
   if(month===1)await page.locator('#load').click();
  }
  console.log(foe,'reserve review and reload passed');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Atlas fleet warnings and intelligence passed desktop English and mobile Chinese.');
}finally{await browser.close()}
