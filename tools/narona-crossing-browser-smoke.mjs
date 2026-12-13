// A real atlas command over the historically navigable Neretva approach.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {portZone} from '../naval.js';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'outputs','narona-crossing');await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
const saved=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 const state=newGrandGame('senate'),army=state.armies.find(a=>a.id==='italy'),fleet=state.naval.fleets.find(f=>f.id==='senate-adriatic');
 state.seed=2027;state.difficulty='standard';
 state.regions.find(r=>r.id==='t073').owner='senate';
 for(const id of ['t077','t080','t074'])state.regions.find(r=>r.id===id).owner='egypt';
 army.region='epirus';army.men=5200;
 fleet.port='epirus';fleet.zone=portZone('epirus');
 await page.evaluate(save=>{localStorage.setItem('spqr-lang','en');localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(save))},state);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.locator('[data-army="italy"]').first().evaluate(element=>element.click());
 await page.locator('.reachable-destination').filter({hasText:'Narona'}).first().evaluate(element=>element.click());
 assert.match(await page.locator('.route-breakdown').innerText(),/schematic Neretva approach/);
 assert.match(await page.locator('.route-breakdown').innerText(),/large-force landing capacity/);
 const noteColor=await page.locator('.route-breakdown').evaluate(element=>getComputedStyle(element).color);
 assert.ok(Number(noteColor.match(/\d+/)?.[0])>180,`route history must remain legible on the dark command panel: ${noteColor}`);
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);window.__naronaMap=map;map.jumpTo({center:[18.1,42.5],zoom:7})});
 await page.locator('#map-charting').waitFor({state:'visible',timeout:5000});
 await page.locator('#map-charting').waitFor({state:'hidden',timeout:30000});
 await page.waitForFunction(()=>window.__naronaMap.areTilesLoaded()&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99,null,{timeout:30000});
 await page.screenshot({path:resolve(output,'narona-route-en-1440.png')});
 await page.locator('#language').click();
 assert.match(await page.locator('.route-breakdown').innerText(),/内雷特瓦河入口为示意/);
 await page.screenshot({path:resolve(output,'narona-route-zh-1440.png')});
 await page.setViewportSize({width:390,height:844});
 await page.locator('.route-breakdown').scrollIntoViewIfNeeded();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false,'phone atlas should not overflow horizontally');
 await page.screenshot({path:resolve(output,'narona-route-zh-390.png')});
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#language').click();
 await page.locator('#lab-orders button').click();
 let current=await saved();
 assert.equal(current.armies.find(a=>a.id==='italy').move?.to,'t073');
 assert.equal(current.armies.find(a=>a.id==='italy').move?.sea,true);
 assert.equal(current.naval.fleets.find(f=>f.id==='senate-adriatic').order?.kind,'transport');
 await page.locator('#advance').click();
 current=await saved();
 assert.equal(current.armies.find(a=>a.id==='italy').move?.sea,true);
 await page.locator('#language').click();
 await page.locator('#load').click();
 for(let month=0;month<6;month++){
  const before=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,before);
  current=await saved();
  if(current.armies.find(a=>a.id==='italy').region==='t073')break;
 }
 assert.equal(current.armies.find(a=>a.id==='italy').region,'t073');
 assert.equal(current.naval.fleets.find(f=>f.id==='senate-adriatic').port,'t073');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Narona atlas crossing passed: bilingual uncertainty, transport order, save reload and landing');
}finally{await browser.close()}
