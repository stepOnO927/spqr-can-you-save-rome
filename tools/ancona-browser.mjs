import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {ancona} from './ancona.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(process.env.SPQR_PREVIEW_URL||'http://spqr.test/'))missing.push(response.url())});
try{
 if(!process.env.SPQR_PREVIEW_URL)await page.route('https://**/*',route=>route.abort());
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
 const el=q=>page.locator(q);
 const s=ancona();
 await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
 await el('#upload-save-file').setInputFiles({name:'ancona.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await el('#start-overlay').waitFor({state:'hidden'});
 await el('#development').click();
 const trade=el('[data-trade-seller="caesar"][data-trade-id="port-facilities"]');
 assert.match(await trade.innerText(),/42/);
 await trade.click();
 const save=async()=>{
  await el('#save').click();
  return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 };
 const paid=await save();
 assert.equal(paid.factions.parthia.treasury,s.factions.parthia.treasury-42);
 assert.equal(paid.factions.caesar.treasury,71);
 const output=resolve(root,'outputs','ancona');
 await mkdir(output,{recursive:true});
 await writeFile(resolve(output,'ancona-before-trade.json'),JSON.stringify(s));
 await writeFile(resolve(output,'ancona-after-trade.json'),JSON.stringify(paid));
 // Replay the exported save from a clean entry screen, not the open session.
 await page.evaluate(()=>localStorage.clear());
 await page.reload({waitUntil:'domcontentloaded',timeout:90000});
 await el('#upload-save-file').setInputFiles(resolve(output,'ancona-after-trade.json'));
 await el('#start-overlay').waitFor({state:'hidden'});
 const cash=[];
 for(let i=0;i<6;i++){
  await el('#advance').click();
  const run=await save();
  const f=run.naval.fleets.find(x=>x.id==='caesar-adriatic'),a=run.armies.find(x=>x.id==='xiii');
  cash.push(run.factions.caesar.treasury);
  if(i<2)assert.equal(f.mobilizing,2-i);
  if(i===2)assert.equal(f.order.targetPort,'t013');
  if(i===3||i===4){
   assert.equal(a.move.transportFleetId,f.id);
   assert.equal(f.order.armyId,a.id);
   assert.equal(a.move.to,'cisalpine');
   assert.equal(a.men,2986);
  }
  if(i===5){
   assert.equal(a.region,'cisalpine');
   assert.equal(a.reconPending?.kind,'probe');
   assert.equal(a.men+a.reconPending.loss,2986);
   assert.equal(f.port,a.region);
   assert.ok(run.development.parthia.knownMaterial.includes('port-facilities'));
  }
  if([0,2,4].includes(i)){await el('#load').click();await el('#language').click()}
 }
 assert.deepEqual(cash,[63,61,59,36,27,18]);
 let fresh=newGrandGame('parthia');fresh.seed=12345;
 for(let month=1;month<=6;month++)tick(fresh);
 fresh=upgradeSave(JSON.parse(JSON.stringify(fresh)));
 await page.evaluate(()=>localStorage.clear());
 await page.reload({waitUntil:'domcontentloaded',timeout:90000});
 await el('#upload-save-file').setInputFiles({name:'august.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fresh))});
 await el('#start-overlay').waitFor({state:'hidden'});
 const observer=[];
 for(let month=7;month<=15;month++){
  await el('#advance').click();
  const run=await save(),unit=run.armies.find(a=>a.id==='xiii'),ship=run.naval.fleets.find(f=>f.id==='caesar-adriatic');
  observer.push(run.factions.caesar.treasury);
  if(month===8)assert.equal(ship.mobilizing,2);
  if(month===11)assert.equal(unit.move.transportFleetId,ship.id);
  if(month===13){
   assert.equal(unit.region,'cisalpine');
   assert.equal(ship.port,unit.region);
   assert.ok(ship.reserve);
  }
  if([8,11,12].includes(month)){await el('#load').click();await el('#language').click()}
 }
 assert.deepEqual(observer,[25,48,46,44,26,11,2,1,0]);
 console.log('Independent evacuation',observer);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('XIII returned to Ravenna after three bilingual reloads',cash);
}finally{await browser.close()}
