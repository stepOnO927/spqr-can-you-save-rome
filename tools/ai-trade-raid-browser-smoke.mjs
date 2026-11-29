// Stage an African wartime sea front, then use the real campaign controls to
// check AI raid orders, captured goods, saved state and bilingual reports.
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import assert from 'node:assert/strict';
import { newGrandGame } from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(30000);
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try {
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:base==='http://spqr.test'?30000:60000});
 const state=newGrandGame('senate'),raider=state.naval.fleets.find(f=>f.id==='caesar-adriatic'),route=state.naval.routes.find(r=>r.id==='african-oil');
 state.armies=state.armies.filter(a=>a.owner!=='caesar');state.factions.caesar.treasury=250;
 raider.port=null;raider.zone='african';raider.supply=100;
 for(const pirate of state.naval.pirates){pirate.ships=0;pirate.pressure=0}
 route.last={year:state.year,month:state.month,reason:'delivered',amount:2,security:75};
 await page.locator('#upload-save-file').setInputFiles({name:'senate-african-commerce.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 const events=[];
 for(let i=0;i<8;i++){
  if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
  const before=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before,{timeout:30000});
  if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
  await page.locator('#save').click();
  if(i===2)await page.locator('#load').click();
  const event=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('spqr-save-1'));return {date:`${s.month}/${Math.abs(s.year)} BCE`,order:s.naval.fleets.find(f=>f.id==='caesar-adriatic')?.order?.kind,oil:s.naval.stock.caesar.oil,raids:s.naval.reports.filter(r=>r.kind==='trade-raid'&&r.raider==='caesar'&&r.captured>0).length}});
  events.push(event);
  if(event.raids)break;
 }
 assert.ok(events.some(e=>e.order==='raid'),'AI must issue a real trade-raid fleet order');
 assert.ok(events.at(-1).raids>0&&events.at(-1).oil>0,'a real shipment must lose cargo');
 await page.locator('#naval').click();await page.locator('[data-naval-tab="reports"]').click();
 assert.match(await page.locator('.naval-content').innerText(),/Trade raid.*Cargo seized/s);
 await page.locator('#language').click();
 assert.match(await page.locator('.naval-content').innerText(),/商路袭扰.*夺得货物/s);
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({events,errors,missing}));
} finally { await browser.close() }
