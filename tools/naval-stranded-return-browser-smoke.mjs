// A lost harbor leaves a reserved squadron offshore; recover it through atlas controls.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';
import {advanceNaval,reserveFleet,fleetUpkeepDue} from '../naval.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(30000);
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
const squadron=s=>s.naval.fleets.find(f=>f.id==='caesar-adriatic');
const save=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 const fixture=newGrandGame('caesar'),fleet=squadron(fixture);
 assert.equal(reserveFleet(fixture,'caesar',fleet.id).ok,true);
 fixture.regions.find(r=>r.id===fleet.port).owner='senate';
 fixture.naval.fleets.find(f=>f.owner==='senate').zone='ligurian';
 advanceNaval(fixture);
 assert.equal(fleet.port,null);assert.equal(fleet.reserve,false);
 const offshoreCost=fleetUpkeepDue(fleet);
 fixture.factions.caesar.treasury=-70;
 await page.locator('#upload-save-file').setInputFiles({name:'stranded-caesar.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 await page.locator('#naval').click();
 await page.locator('[data-naval-tab="fleets"]').click();
 const warning=page.locator('[data-idle-sea-warning="caesar-adriatic"]');
 assert.match(await warning.innerText(),new RegExp(`costs ${offshoreCost}¤/month`));
 assert.match(await warning.innerText(),/Aquileia/);
 assert.match(await warning.innerText(),/Sailing and hostile fleets remain risks/);
 await page.locator('#language').click();
 assert.match(await warning.innerText(),/舰队在海上待命，每月维护/);
 assert.match(await warning.innerText(),/阿奎莱亚/);
 await page.locator('#language').click();
 await page.locator('[data-return-nearest="caesar-adriatic"]').click();
 let state=await save();assert.equal(squadron(state).order?.kind,'return');assert.equal(squadron(state).order?.targetPort,'t003');
 assert.equal(state.factions.caesar.treasury,-70,'the return order must work even in debt');
 const before=await page.locator('#turn-date').innerText();
 await page.locator('#advance').click();
 await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before);
 state=await save();assert.equal(squadron(state).port,'t003');assert.equal(squadron(state).order,null);
 await page.locator('#naval').click();await page.locator('[data-naval-tab="fleets"]').click();
 await page.locator('[data-reserve="caesar-adriatic"]').click();
 state=await save();assert.equal(squadron(state).reserve,true);
 const reserveCost=fleetUpkeepDue(squadron(state));assert.ok(reserveCost<offshoreCost);
 await page.locator('#load').click();
 const restored=await save();assert.equal(squadron(restored).port,'t003');assert.equal(squadron(restored).reserve,true);assert.equal(fleetUpkeepDue(squadron(restored)),reserveCost);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({offshoreCost,reserveCost,returnPort:squadron(restored).port,treasuryAtOrder:-70,errors,missing},null,2));
}finally{await browser.close()}
