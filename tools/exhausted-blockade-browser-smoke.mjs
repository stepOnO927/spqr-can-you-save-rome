// Import a genuine campaign at the end of a naval station and follow the UI.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame,orderFleet} from '../engine.js';
import {portZone} from '../naval.js';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const mission=process.env.SPQR_STATION_KIND==='patrol'?'patrol':'blockade',reportKind=mission==='patrol'?'station-ended':'blockade-ended';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:60000});
 const state=newGrandGame('senate'),fleet=state.naval.fleets.find(item=>item.id==='senate-adriatic');
 state.naval.fleets=[fleet];fleet.port=null;fleet.zone=portZone('cisalpine');fleet.supply=20;
 assert.equal(orderFleet(state,'senate',fleet.id,mission,mission==='patrol'?fleet.zone:'cisalpine').ok,true);
 await page.locator('#upload-save-file').setInputFiles({name:'blockade-at-sea.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 const date=await page.locator('#turn-date').innerText();
 await page.locator('#advance').click();
 await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,date,{timeout:30000});
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.naval.fleets.find(item=>item.id==='senate-adriatic').order?.kind,'return');
 assert.equal(saved.naval.reports.filter(report=>report.kind===reportKind).length,1);
 await page.locator('#naval').click();
 await page.locator('[data-naval-tab="reports"]').click();
 assert.match(await page.locator('.naval-content').innerText(),mission==='patrol'?/SEA MISSION ENDED/:/BLOCKADE ENDED/);
 assert.match(await page.locator('.naval-content').innerText(),/Stores ran low/);
 assert.match(await page.locator('.naval-content').innerText(),/returning to|Returning to/);
 await page.locator('#language').click();
 await page.locator('#naval').click();
 await page.locator('[data-naval-tab="reports"]').click();
 assert.match(await page.locator('.naval-content').innerText(),mission==='patrol'?/海上任务结束/: /封锁结束/);
 assert.match(await page.locator('.naval-content').innerText(),/补给不足/);
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({mission,returningTo:saved.naval.fleets.find(item=>item.id==='senate-adriatic').order.targetPort,reports:saved.naval.reports.filter(report=>report.kind===reportKind).length,errors,missing}));
}finally{await browser.close()}
