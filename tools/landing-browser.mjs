import {landingDrill} from './adriatic-convoy.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','landing');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(process.env.SPQR_PREVIEW_URL||'http://spqr.test/'))missing.push(response.url())});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
 const el=q=>page.locator(q);
 const {s,armyId,convoy}=landingDrill();
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:75000});
 await el('#upload-save-file').setInputFiles({name:'landing.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await el('#start-overlay').waitFor({state:'hidden'});
 await el('#advance').click();
 await el('#recent-battle').waitFor({state:'attached'});
 if(!await el('#recent-battle').isVisible())await el('#brief-toggle').click();
 await el('#recent-battle').click();
 const review=el('.after-action');
 assert.match(await review.innerText(),/covered 1 of 1/);
 assert.match(await review.innerText(),/landing factor 93%/);
 await el('#language').click();
 assert.match(await review.innerText(),/1\/1 支得到战舰掩护/);
 await review.scrollIntoViewIfNeeded();
 await page.screenshot({path:resolve(output,'landing-zh.png')});
 await el('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const unit=saved.armies.find(x=>x.id===armyId);
 assert.equal(unit.move.returning,true);
 assert.equal(saved.naval.fleets.find(f=>f.id===convoy).order.armyId,armyId);
 await el('#advance').click();
 await el('#save').click();
 const home=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(home.armies.find(x=>x.id===armyId).move,null);
 assert.equal(home.naval.fleets.find(f=>f.id===convoy).port,'italiaS');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Bilingual Adriatic landing, escort cover, defeat, return and save passed',base);
}finally{await browser.close()}
