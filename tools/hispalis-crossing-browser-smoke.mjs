// Exercise the inland Baetis embarkation in the real atlas and both languages.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {portZone} from '../naval.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','hispalis-crossing');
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
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 const state=newGrandGame('senate'),army=state.armies.find(a=>a.id==='italy'),fleet=state.naval.fleets.find(f=>f.id==='senate-adriatic');
 state.seed=2027;state.difficulty='standard';
 army.region='t062';army.men=5200;
 for(const id of ['t062','t109'])state.regions.find(r=>r.id===id).owner='senate';
 for(const id of ['t063','t064'])state.regions.find(r=>r.id===id).owner='egypt';
 fleet.port='t062';fleet.zone=portZone('t062');fleet.ships.transport=2;
 await page.evaluate(save=>{localStorage.setItem('spqr-lang','en');localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(save))},state);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[-6.1,37],zoom:7.1})});
 await page.waitForTimeout(2200);
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting')?.hidden},null,{timeout:60000});
 await page.locator('[data-army="italy"]').first().click();
 await page.locator('.reachable-destination').filter({hasText:'Tingis'}).first().evaluate(element=>element.click());
 const previewModes=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getSource('preview')._data.features.map(feature=>feature.properties.mode)});
 assert.deepEqual(previewModes,['river','ordinary']);
 assert.match(await page.locator('.route-breakdown').innerText(),/Hispalis: Strabo describes sizable merchant vessels on the Baetis/);
 assert.match(await page.locator('.route-breakdown').innerText(),/does not establish the 49 BCE channel or capacity/);
 await page.screenshot({path:resolve(output,'baetis-route-en-1440.png')});
 await page.locator('#language').click();
 assert.match(await page.locator('.route-breakdown').innerText(),/希斯帕利斯：斯特拉波记述贝提斯河/);
 await page.setViewportSize({width:390,height:844});
 await page.locator('.route-breakdown').scrollIntoViewIfNeeded();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
 await page.screenshot({path:resolve(output,'baetis-route-zh-390.png')});
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#language').click();
 await page.locator('#lab-orders button').click();
 let current=await saved();
 assert.equal(current.armies.find(a=>a.id==='italy').move?.to,'t109');
 assert.equal(current.armies.find(a=>a.id==='italy').move?.sea,true);
 assert.equal(current.naval.fleets.find(f=>f.id==='senate-adriatic').order?.kind,'transport');
 await page.locator('#advance').click();
 current=await saved();
 assert.equal(current.armies.find(a=>a.id==='italy').move?.sea,true);
 await page.locator('#load').click();
 for(let month=0;month<8;month++){
  const before=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,before);
  current=await saved();
  if(current.armies.find(a=>a.id==='italy').region==='t109')break;
 }
 assert.equal(current.armies.find(a=>a.id==='italy').region,'t109');
 assert.equal(current.naval.fleets.find(f=>f.id==='senate-adriatic').port,'t109');
 await page.locator('[data-army="italy"]').first().click();
 await page.locator('.reachable-destination').filter({hasText:'Hispalis'}).first().evaluate(element=>element.click());
 const reverseModes=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getSource('preview')._data.features.map(feature=>feature.properties.mode)});
 assert.deepEqual(reverseModes,['ordinary','river']);
 assert.deepEqual(errors,[]);
 console.log('Hispalis atlas crossing passed: bilingual river warning, transport order, save reload and landing');
}finally{await browser.close()}
