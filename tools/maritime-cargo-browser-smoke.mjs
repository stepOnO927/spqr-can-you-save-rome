import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {advanceNaval} from '../naval.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const s=newGrandGame('senate');s.wars=[];s.naval.pirates=[];
  for(const [id,slot] of [['maritime-administration','government'],['commercial-treaties','diplomacy']]){s.development.senate.knownIdeas.push(id);s.development.senate.slots[slot].push(id)}
  advanceNaval(s);
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#upload-save-file').setInputFiles({name:'cargo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  if(width<700)await page.locator('#mobile-menu').click();
  await page.locator('#naval').click();
  await page.locator('[data-naval-tab="trade"]').click();
  assert.match(await page.locator('.naval-content').innerText(),/Base contract volume 2 · Current loading limit 4/);
  await page.locator('[data-naval-tab="jobs"]').click();
  assert.match(await page.locator('.naval-content').innerText(),/Higher planned cargo into owned ports \(up to 4 per ship\)/);
  await page.locator('#language').click();
  await page.locator('[data-naval-tab="trade"]').click();
  assert.match(await page.locator('.naval-content').innerText(),/基础合约量 2 · 当前装载上限 4/);
  await page.locator('[data-naval-tab="jobs"]').click();
  assert.match(await page.locator('.naval-content').innerText(),/驶往己方港口的计划货量提高（每艘最多 4）/);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,tradeAndOfficerBilingual:true,pageErrors:errors.length,missing:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
