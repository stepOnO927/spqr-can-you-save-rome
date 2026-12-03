// Follow a multi-zone troop voyage through the real campaign command UI.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGrandGame,portZone,orderFleet}=await import('/engine.js');
  const {stageHandoff}=await import('/view-handoff.js');
  const state=newGrandGame('senate'),unit=state.armies.find(a=>a.id==='italy'),own=state.naval.fleets.find(f=>f.id==='senate-adriatic'),enemy=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
  state.seed=14;unit.region='t016';unit.men=5200;own.port='t016';own.zone=portZone('t016');
  state.regions.find(r=>r.id==='africa').owner='caesar';state.factions.senate.treasury=250;state.factions.caesar.treasury=250;state.naval.pirates=[];
  enemy.port=null;enemy.zone='african';enemy.ships={quinquereme:4,trireme:2};enemy.sailors=1600;enemy.hull=100;enemy.supply=100;enemy.morale=80;
  if(!orderFleet(state,'caesar',enemy.id,'intercept','african').ok)throw Error('Cannot stage enemy patrol');
  stageHandoff(sessionStorage,state,'campaign');
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#open-atlas').click();
 await page.locator('.maplibregl-canvas').waitFor({timeout:60000});
 await page.waitForFunction(()=>document.querySelector('#status')?.style.display==='none',null,{timeout:60000});
 await page.locator('[data-army="italy"]').first().evaluate(element=>element.click());
 await page.locator('#lab-orders select').selectOption('africa');
 await page.locator('#lab-orders button').click();
 assert.equal(await page.locator('.prebattle-screen').count(),1,'an enemy-held destination needs a prebattle choice');
 assert.match(await page.locator('.prebattle-screen').innerText(),/convoy stores at sea/i);
 await page.locator('#attack-anyway').click();
 const save=async()=>{await page.locator('#save').click();return JSON.parse(await page.evaluate(()=>localStorage.getItem('spqr-save-1')))};
 let state=await save(),army=state.armies.find(a=>a.id==='italy'),ship=state.naval.fleets.find(f=>f.id==='senate-adriatic');
 assert.deepEqual(ship.order.path,['sicilian','african']);
 assert.equal(army.move?.transportFleetId,ship.id);
 const startingMarker=await page.locator('[data-army="italy"]').evaluate(element=>element.closest('.maplibregl-marker')?.style.transform);
 await page.locator('#advance').click();
 state=await save();army=state.armies.find(a=>a.id==='italy');ship=state.naval.fleets.find(f=>f.id==='senate-adriatic');
 assert.equal(ship.zone,'sicilian');assert.equal(army.move?.returning,undefined);
 const seaMarker=await page.locator('[data-army="italy"]').evaluate(element=>element.closest('.maplibregl-marker')?.style.transform);
 assert.notEqual(seaMarker,startingMarker,'the army standard should move with its convoy at sea');
 await page.locator('[data-army="italy"]').evaluate(element=>element.click());
 assert.match(await page.locator('#command-detail').innerText(),/Sicilian Sea|Sicilian|Convoy stores/i);
 assert.match(await page.locator('#command-detail').innerText(),/Convoy stores/i);
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.locator('#load').click();
 await page.locator('[data-army="italy"]').evaluate(element=>element.click());
 assert.match(await page.locator('#command-detail').innerText(),/舰队存粮/);
 await page.locator('#advance').click();
 state=await save();army=state.armies.find(a=>a.id==='italy');ship=state.naval.fleets.find(f=>f.id==='senate-adriatic');
 const report=state.naval.reports.find(r=>r.kind==='battle'&&r.participants?.includes(ship.id));
 assert.ok(report,'the African-zone intercept must produce a real naval report');
 assert.equal(report.zone,'african');assert.equal(army.move?.returning,true);assert.equal(ship.order?.kind,'return');
 assert.deepEqual(ship.order.path,['sicilian','tyrrhenian']);
 await page.locator('#naval').click();
 const chineseReport=await page.locator('.naval-content').innerText();
 assert.match(chineseReport,/战|拦截|运输/);
 await page.locator('#load').click();
 state=await save();assert.equal(state.naval.reports.filter(r=>r.id===report.id).length,1);
 for(let month=0;month<3;month++)await page.locator('#advance').click();
 state=await save();army=state.armies.find(a=>a.id==='italy');ship=state.naval.fleets.find(f=>f.id==='senate-adriatic');
 assert.equal(army.region,'t016');assert.equal(army.move,null);assert.equal(ship.port,'t016');
 assert.equal(state.naval.reports.filter(r=>r.id===report.id).length,1);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({date:`${state.year}/${state.month}`,battleId:report.id,zone:report.zone,casualties:report.transportDisruptions?.[ship.id]?.casualties,returnedMen:army.men,returnPort:ship.port,language:'zh-CN',errors,missing}));
}finally{await browser.close()}
