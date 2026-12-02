import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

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
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'senate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(newGrandGame('senate')))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await page.locator('[data-army="pompey"]').click();
  await page.locator('#lab-orders select').selectOption('italiaN');
  assert.match(await page.locator('.route-breakdown').innerText(),/Via Flaminia: Apennine crossing slows march and supply/);
  assert.match(await page.locator('.preview-detail').innerText(),/Ariminum/);
  await page.locator('#language').click();
  assert.match(await page.locator('.route-breakdown').innerText(),/弗拉米尼亚大道：亚平宁山口，行军及补给较慢/);
  assert.match(await page.locator('.preview-detail').innerText(),/阿里米努姆/);
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,passPreview:true,bilingual:true,pageErrors:errors.length,missing:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
