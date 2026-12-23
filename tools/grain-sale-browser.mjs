import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const opening=newGrandGame('caesar');
Object.assign(opening.factions.caesar,{treasury:-16,food:150});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const [lang,width] of [['en',1440],['zh',390]]){
  const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).host==='spqr.test')errors.push(`${r.status()} ${r.url()}`)});
  await context.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
  if(lang==='zh'){await page.evaluate(()=>localStorage.setItem('spqr-lang','zh'));await page.reload({waitUntil:'domcontentloaded'})}
  const file={name:'caesar.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(opening))};
  await page.locator('#entry-file').setInputFiles(file);
  await page.locator('[data-tab="government"]').click();
  async function sell(){
   const button=page.locator('#sell-reserve-grain');
   assert.match(await button.innerText(),lang==='zh'?/出售 64 粮食/:/Sell 64 grain/i);
   await button.click();
   assert.match(await page.locator('[data-grain-receipt]').innerText(),/64.*32/);
   assert.equal(await button.count(),0);
  }
  await sell();
  await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#upload-save-file').setInputFiles(file);
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await page.locator('#resources-help').evaluate(el=>el.click());
  await sell();
  for(const id of ['#save','#load']){
   if(!await page.locator(id).isVisible())await page.locator('#mobile-menu').click();
   await page.locator(id).click();
  }
  const court=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).factions.caesar);
  assert.equal(court.treasury,16);assert.equal(court.food,86);
  await page.locator('#resources-help').evaluate(el=>el.click());
  await page.locator('[data-grain-receipt]').waitFor();
  assert.equal(await page.locator('#sell-reserve-grain').count(),0);
  assert.deepEqual(errors,[]);
  console.log({base,lang,width,treasury:court.treasury,grain:court.food});
  await context.close();
 }
}finally{await browser.close()}
