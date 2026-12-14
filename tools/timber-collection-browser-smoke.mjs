import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  const clickHud=async selector=>{if(width<700&&!await page.locator(selector).isVisible())await page.locator('#mobile-menu').click();await page.locator(selector).click()};
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep)){await route.abort();return}
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  const initial=newGrandGame('senate'),before=initial.development.senate.materials.timber;
  await page.locator('#upload-save-file').setInputFiles({name:'senate-timber.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(initial))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await page.locator('.grand-site[data-site="t013"]').first().waitFor({state:'attached'});
  await page.locator('.grand-site[data-site="t013"]').first().evaluate(element=>element.click());
  assert.match(await page.locator('.dev-construction').innerText(),/Monthly material collection \(storage limit 100\): \+4 stone · \+4 timber/);
  assert.match(await page.locator('.dev-construction').innerText(),/mapped timber sites supply timber/);
  await page.locator('#language').click();
  assert.match(await page.locator('.dev-construction').innerText(),/每月材料采集（库存上限100）: \+4 石材 · \+4 木材/);
  assert.match(await page.locator('.dev-construction').innerText(),/标注木材资源的地区提供木材/);
  const date=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,date);
  await clickHud('#save');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.materials.timber,before+4,'the rendered monthly turn must credit timber');
  await clickHud('#load');
  await clickHud('#save');
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(restored.development.senate.materials.timber,before+4,'save reload must keep collected timber');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,initialTimber:before,afterTurn:restored.development.senate.materials.timber,bilingual:true,errors:errors.length,missing:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
