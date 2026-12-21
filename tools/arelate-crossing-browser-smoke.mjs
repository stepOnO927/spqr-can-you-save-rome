// Exercise Arelate's schematic Rhône-delta army voyage through the real atlas.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {portZone} from '../naval.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','arelate-crossing');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
const saved=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 const state=newGrandGame('caesar'),army=state.armies.find(a=>a.id==='viii'),fleet=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
 state.seed=2027;state.difficulty='standard';state.naval.pirates=[];
 army.region='t046';army.men=5200;
 for(const id of ['t046','t060'])state.regions.find(r=>r.id===id).owner='caesar';
 fleet.port='t046';fleet.zone=portZone('t046');fleet.ships.transport=2;fleet.reserve=false;fleet.mobilizing=0;
 await page.evaluate(save=>{localStorage.setItem('spqr-lang','en');localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(save))},state);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[4.1,42.9],zoom:6.5})});
 await page.waitForTimeout(2200);
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting')?.hidden},null,{timeout:60000});
 await page.locator('[data-army="viii"]').first().click();
 await page.locator('.reachable-destination').filter({hasText:'Emporiae'}).first().evaluate(element=>element.click());
 const modes=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getSource('preview')._data.features.map(feature=>feature.properties.mode)});
 assert.deepEqual(modes,['river','ordinary']);
 assert.match(await page.locator('.route-breakdown').innerText(),/Arelate: Caesar reports warships built here/);
 assert.match(await page.locator('.route-breakdown').innerText(),/onward Emporiae voyage is a game corridor/);
 await page.screenshot({path:resolve(output,'arelate-route-en-1440.png')});
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[4.76,43.46],zoom:8})});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting')?.hidden},null,{timeout:60000});
 await page.waitForTimeout(1500);
 await page.screenshot({path:resolve(output,'arelate-delta-en-1440.png')});
 await page.locator('#language').click();
 assert.match(await page.locator('.route-breakdown').innerText(),/阿雷拉特：凯撒记述前49年在此造舰/);
 await page.setViewportSize({width:390,height:844});
 await page.locator('.route-breakdown').scrollIntoViewIfNeeded();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
 await page.screenshot({path:resolve(output,'arelate-route-zh-390.png')});
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#language').click();
 await page.locator('#lab-orders button').click();
 const active=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getSource('marches')._data.features.filter(f=>f.properties.army==='viii').map(f=>f.properties.mode)});
 assert.deepEqual(active,modes,'the ordered voyage retains its river and open sea legs');
 let current=await saved();
 assert.equal(current.armies.find(a=>a.id==='viii').move?.to,'t060');
 assert.equal(current.armies.find(a=>a.id==='viii').move?.sea,true);
 assert.equal(current.naval.fleets.find(f=>f.id==='caesar-adriatic').order?.kind,'transport');
 await page.locator('#advance').click();
 current=await saved();
 assert.equal(current.armies.find(a=>a.id==='viii').move?.sea,true);
 await page.locator('#load').click();
 for(let month=0;month<9;month++){
  const before=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,before);
  current=await saved();
  if(current.armies.find(a=>a.id==='viii').region==='t060')break;
 }
 assert.equal(current.armies.find(a=>a.id==='viii').region,'t060');
 assert.equal(current.naval.fleets.find(f=>f.id==='caesar-adriatic').port,'t060');
 await page.locator('[data-army="viii"]').first().click();
 await page.locator('.reachable-destination').filter({hasText:'Arelate'}).first().evaluate(element=>element.click());
 const reverse=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getSource('preview')._data.features.map(feature=>feature.properties.mode)});
 assert.deepEqual(reverse,['ordinary','river']);
 // A hostile port across this water must not offer a free army scout/probe.
 const hostile=newGrandGame('senate'),raiders=hostile.armies.find(a=>a.id==='spain'),escort=hostile.naval.fleets.find(f=>f.id==='senate-adriatic');
 raiders.region='t046';raiders.men=4000;hostile.regions.find(r=>r.id==='t046').owner='senate';hostile.regions.find(r=>r.id==='t060').owner='caesar';
 for(const id of ['t044','t045','t050'])hostile.regions.find(r=>r.id===id).owner='caesar';
 escort.port='t046';escort.zone=portZone('t046');escort.ships.transport=2;escort.reserve=false;escort.mobilizing=0;
 await page.addInitScript(save=>{localStorage.setItem('spqr-lang','zh');localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(save))},hostile);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[4.7,43.55],zoom:6.5})});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting')?.hidden},null,{timeout:60000});
 await page.locator('[data-army="spain"]').first().click();
 await page.locator('.reachable-destination').filter({hasText:'恩波里埃'}).first().evaluate(element=>element.click());
 await page.locator('#lab-orders button').click();
 assert.equal(await page.locator('#screen-scouts').isDisabled(),true);
 assert.equal(await page.locator('#screen-probe').isDisabled(),true);
 assert.match(await page.locator('.prebattle-screen').innerText(),/陆军斥候与接敌试探需要相邻的陆路/);
 assert.deepEqual(errors,[]);
 console.log('Arelate atlas crossing passed: bilingual canal warning, transport order, save reload, landing, reverse preview, and no free sea scouts');
}finally{await browser.close()}
