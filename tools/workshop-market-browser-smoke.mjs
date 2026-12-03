import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..'),game=newGrandGame('senate');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const owned=game.regions.filter(site=>site.owner==='senate');
for(const site of game.regions)if(owned.length<32&&site.owner!=='senate'){site.owner='senate';owned.push(site)}
const site=game.regions.find(region=>region.id==='roma');
for(const province of owned.filter(region=>region!==site).slice(0,31))province.buildings.push('workshop');
game.development.senate.knownMaterial.push('craft-workshops');game.factions.senate.treasury=1000;
const file={name:'workshop-market.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))};
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const surface of ['main','atlas'])for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,filePath=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!filePath.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(filePath)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(filePath)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  if(surface==='main'){
   await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
   await page.locator('#entry-file').setInputFiles(file);
   await page.locator('[data-tab="government"]').click();
   assert.match(await page.locator('.inspector').innerText(),/Craft market saturation \(after 30 workshops\)/);
   await page.locator('[data-tab="map"]').click();await page.locator('#region-choice').selectOption(site.id);
   assert.match(await page.locator('.dev-construction').innerText(),/31 built nationwide; gross income falls to \+1¤\/month from workshop 31/);
   await page.locator('#lang').click();await page.locator('[data-tab="government"]').click();
   assert.match(await page.locator('.inspector').innerText(),/作坊市场饱和（超过30座）/);
   await page.locator('[data-tab="map"]').click();await page.locator('#region-choice').selectOption(site.id);
   assert.match(await page.locator('.dev-construction').innerText(),/全国已建 31 座；第 31 座起毛收入降为 \+1¤\/月/);
  }else{
   await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
   await page.locator('#start-overlay').waitFor({state:'visible'});
   await page.locator('#upload-save-file').setInputFiles(file);
   await page.locator('#start-overlay').waitFor({state:'hidden'});
   await page.locator(`.grand-site[data-site="${site.id}"]`).first().evaluate(element=>element.click());
   assert.match(await page.locator('.dev-construction').innerText(),/31 built nationwide; gross income falls to \+1¤\/month from workshop 31/);
   if(width<700)await page.locator('#mobile-menu').click();
   await page.locator('#resources-help').click();
   assert.match(await page.locator('#command-detail').innerText(),/Craft market saturation \(after 30 workshops\)/);
   await page.locator('#language').click();
   assert.match(await page.locator('#command-detail').innerText(),/作坊市场饱和（超过30座）/);
   await page.locator(`.grand-site[data-site="${site.id}"]`).first().evaluate(element=>element.click());
   assert.match(await page.locator('.dev-construction').innerText(),/全国已建 31 座；第 31 座起毛收入降为 \+1¤\/月/);
  }
  if(width===390){
   const row=page.locator('.dev-construction .dev-build-row:has([data-build="workshop"])').first();
   const layout=await row.evaluate(element=>{const info=element.firstElementChild.getBoundingClientRect(),button=element.querySelector('[data-build="workshop"]').getBoundingClientRect();return {infoWidth:info.width,stacked:button.top>=info.bottom-1}});
   assert.ok(layout.infoWidth>=180&&layout.stacked,`the mobile construction quote must be readable: ${JSON.stringify(layout)}`);
   await row.screenshot({path:resolve(root,`outputs/workshop-market-${surface}-mobile.png`)});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({surface,width,bilingual:true,marketQuote:true,budget:true,pageErrors:0,missing:0}));
  await page.close();
 }
}finally{await browser.close()}
