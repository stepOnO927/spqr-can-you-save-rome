// Exercise the schematic Atax/lagoon voyage in the actual bilingual atlas.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {portZone} from '../naval.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','narbo-crossing');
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
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 const state=newGrandGame('caesar'),army=state.armies.find(a=>a.id==='viii'),fleet=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
 state.seed=2027;state.naval.pirates=[];
 army.region='narbo';army.men=1800;
 fleet.port='narbo';fleet.zone=portZone('narbo');fleet.ships.transport=2;fleet.reserve=false;fleet.mobilizing=0;
 await page.evaluate(save=>{localStorage.setItem('spqr-lang','en');localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(save))},state);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[4.2,43.2],zoom:6.5})});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting')?.hidden},null,{timeout:60000});
 await page.locator('[data-army="viii"]').first().click();
 await page.locator('.reachable-destination').filter({hasText:'Massilia'}).first().evaluate(element=>element.click());
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getSource('preview')._data.features.length===2});
 const modes=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getSource('preview')._data.features.map(feature=>feature.properties.mode)});
 assert.deepEqual(modes,['river','ordinary']);
 assert.match(await page.locator('.route-breakdown').innerText(),/Narbo: its late-Republican harbor used the Atax and lagoon/);
 assert.match(await page.locator('.recon-actions strong').innerText(),/MILITARY RECON · NEARBY LAND TARGET: Emporiae/);
 assert.match(await page.locator('.preview-detail').innerText(),/8/);
 await page.locator('#map-charting').waitFor({state:'hidden'});
 await page.screenshot({path:resolve(output,'narbo-route-en-1440.png')});
 await page.locator('#language').click();
 assert.match(await page.locator('.route-breakdown').innerText(),/纳博：前49年前后的港口由古阿塔克斯河与潟湖接海/);
 assert.match(await page.locator('.recon-actions strong').innerText(),/军事侦察 · 邻近陆路目标：恩波里埃/);
 await page.setViewportSize({width:390,height:844});
 await page.locator('.route-breakdown').scrollIntoViewIfNeeded();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
 await page.screenshot({path:resolve(output,'narbo-route-zh-390.png')});
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#lab-orders button').click();
 let current=await saved();
 assert.equal(current.armies.find(a=>a.id==='viii').move?.to,'t044');
 assert.equal(current.armies.find(a=>a.id==='viii').move?.sea,true);
 assert.equal(current.naval.fleets.find(f=>f.id==='caesar-adriatic').order?.kind,'transport');
 await page.locator('#advance').click();current=await saved();
 assert.equal(current.armies.find(a=>a.id==='viii').move?.sea,true);
 await page.locator('#load').click();
 for(let month=0;month<8;month++){
  const before=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,before);
  current=await saved();
  if(current.armies.find(a=>a.id==='viii').region==='t044')break;
 }
 assert.equal(current.armies.find(a=>a.id==='viii').region,'t044');
 assert.equal(current.naval.fleets.find(f=>f.id==='caesar-adriatic').port,'t044');
 assert.deepEqual(errors,[]);
 console.log('Narbo atlas crossing passed: bilingual lagoon warning, paid transport, mid-voyage reload, landing, and no page or asset errors');
}finally{await browser.close()}
