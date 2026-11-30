// A controlled no-yard Senate save is recovered through the real atlas controls.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(30000);
const errors=[],missing=[],timeline=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
const save=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
const port=s=>s.regions.find(region=>region.id==='t075');
const squadron=s=>s.naval.fleets.find(fleet=>fleet.id==='senate-adriatic');
const advance=async()=>{
 if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
 const before=await page.locator('#turn-date').innerText();
 await page.locator('#advance').click();
 await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before);
};
const selectPort=()=>page.locator('.grand-site[data-site="t075"]').evaluate(element=>element.click());
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 const fixture=newGrandGame('senate');fixture.seed=14;fixture.difficulty='standard';
 fixture.regions.find(region=>region.id==='italiaS').buildings=fixture.regions.find(region=>region.id==='italiaS').buildings.filter(id=>id!=='shipyard');
 const damaged=squadron(fixture);damaged.port='t075';damaged.zone='adriatic';damaged.order=null;damaged.hull=66;
 await page.locator('#upload-save-file').setInputFiles({name:'senate-no-yard.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 await page.locator('#naval').click();
 await page.locator('[data-naval-tab="fleets"]').click();
 assert.match(await page.locator('[data-hull-repair="senate-adriatic"]').innerText(),/No friendly shipyard remains/);
 await page.locator('#language').click();
 assert.match(await page.locator('[data-hull-repair="senate-adriatic"]').innerText(),/己方已无造船厂/);
 await page.locator('#language').click();
 timeline.push({event:'no friendly shipyard',hull:damaged.hull});

 await selectPort();
 assert.ok(await page.locator('[data-build="port"]').count(),'the friendly coastal site must offer a port project');
 await page.locator('[data-build="port"]').click();
 let state=await save();assert.equal(port(state).construction?.buildingId,'port');
 for(let month=0;month<8&&!port(state).buildings.includes('port');month++){await advance();state=await save()}
 assert.ok(port(state).buildings.includes('port'),'the port project must actually complete');
 timeline.push({event:'port completed',date:`${state.year}/${state.month}`});

 await selectPort();
 for(const [kind,needed] of Object.entries({stone:3,timber:4,metal:2})){
  if(state.development.senate.materials[kind]>=needed)continue;
  await page.locator(`[data-buy-material="${kind}"]`).click();
  state=await save();await selectPort();
 }
 assert.ok(await page.locator('[data-build="shipyard"]').count(),'the researched shipyard must appear at the finished port');
 await page.locator('[data-build="shipyard"]').click();
 state=await save();assert.equal(port(state).construction?.buildingId,'shipyard');
 for(let month=0;month<8&&!port(state).buildings.includes('shipyard');month++){await advance();state=await save()}
 assert.ok(port(state).buildings.includes('shipyard'),'the replacement shipyard must actually complete');
 timeline.push({event:'shipyard completed',date:`${state.year}/${state.month}`,hull:squadron(state).hull,timber:state.development.senate.materials.timber,treasury:state.factions.senate.treasury,fleetPort:squadron(state).port});

 if(state.development.senate.materials.timber<1){
  await page.locator('#naval').click();await page.locator('[data-naval-tab="fleets"]').click();
  assert.match(await page.locator('[data-hull-repair="senate-adriatic"]').innerText(),/repairs are paused.*timber/i);
  await page.locator('#language').click();
  assert.match(await page.locator('[data-hull-repair="senate-adriatic"]').innerText(),/船体修复暂停.*木材/);
  await page.locator('#language').click();
  await selectPort();await page.locator('[data-buy-material="timber"]').click();state=await save();
  timeline.push({event:'timber purchased for repairs',timber:state.development.senate.materials.timber,treasury:state.factions.senate.treasury});
 }

 for(let month=0;month<3&&squadron(state).hull<=66;month++){await advance();state=await save()}
 assert.ok(squadron(state).hull>66,`the damaged squadron must regain hull at the new yard: ${JSON.stringify({port:squadron(state).port,hull:squadron(state).hull,timber:state.development.senate.materials.timber,treasury:state.factions.senate.treasury,reserve:squadron(state).reserve})}`);
 await page.locator('#naval').click();await page.locator('[data-naval-tab="fleets"]').click();
 if(squadron(state).hull<100)assert.match(await page.locator('[data-hull-repair="senate-adriatic"]').innerText(),/repairing here/);
 await page.locator('#load').click();
 const restored=await save();assert.ok(port(restored).buildings.includes('shipyard'));assert.equal(squadron(restored).hull,squadron(state).hull);
 timeline.push({event:'hull repaired and save reloaded',date:`${restored.year}/${restored.month}`,hull:squadron(restored).hull});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({timeline,errors,missing},null,2));
}finally{await browser.close()}
