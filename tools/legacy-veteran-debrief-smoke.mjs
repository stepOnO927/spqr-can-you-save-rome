import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const origin=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const output=resolve(root,'outputs','legacy-veteran-debrief');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(origin==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(()=>{
  localStorage.setItem('spqr-lang','en');
  if(!localStorage.getItem('spqr-legacy-profile-v1'))localStorage.setItem('spqr-legacy-profile-v1',JSON.stringify({coins:150,buildings:['camp'],archive:[
   {id:'first',result:'defeat',faction:'senate',battleHistory:[{year:-49,month:2,region:'roma',winner:'caesar',casualties:2554,commander:['Pompey','庞培']}]},
   {id:'second',result:'victory',faction:'caesar',battleHistory:[{year:-48,month:6,region:'roma',winner:'caesar',casualties:200,commander:['Caesar','凯撒']}]}
  ]}));
 });
 await page.goto(new URL('/legacy/',origin).href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-building="camp"]').click();
 assert.match(await page.locator('.veteran-debrief').innerText(),/2,554/);
 assert.equal(await page.locator('.camp-standard-preview strong').evaluate(element=>getComputedStyle(element).color),'rgb(244, 223, 184)');
 await page.screenshot({path:resolve(output,'camp-review-mobile-en.png'),fullPage:true});
 await page.locator('[data-veteran-debrief="0"]').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.equal(saved.coins,200);assert.equal(saved.veteranDebriefs.length,1);
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-building="camp"]').click();
 assert.match(await page.locator('.veteran-debrief').innerText(),/200 casualties/);
 await page.locator('#nav-lang').click();
 assert.match(await page.locator('.veteran-debrief').innerText(),/老兵战斗复盘/);
 await page.locator('[data-veteran-debrief="1"]').click();
 await page.screenshot({path:resolve(output,'camp-reviewed-mobile-zh.png'),fullPage:true});
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.equal(saved.coins,200);assert.equal(saved.veteranDebriefs.length,2);
 assert.equal(await page.locator('[data-veteran-debrief]').count(),0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({reviews:saved.veteranDebriefs.length,coins:saved.coins,language:await page.locator('html').getAttribute('lang'),errors,missing}));
}finally{await browser.close()}
