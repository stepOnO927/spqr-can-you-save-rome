// A real atlas turn checks an AI civic project through save, reload and languages.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:60000});
 const state=newGrandGame('parthia');state.wars=[];state.factions.senate.treasury=1000;
 state.development.senate.knownMaterial.push('urban-drainage');
 state.regions.find(site=>site.id==='roma').civicSatisfaction=20;
 await page.locator('#upload-save-file').setInputFiles({name:'civic-priority.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 const openingDate=await page.locator('#turn-date').innerText();
 await page.locator('#advance').click();
 await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,openingDate,{timeout:30000});
 await page.locator('#save').click();
 const savedDate=await page.locator('#turn-date').innerText();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.regions.find(site=>site.id==='roma').construction?.buildingId,'drain');
 assert.ok(saved.factions.senate.treasury<1000);
 await page.locator('#advance').click();
 await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,savedDate,{timeout:30000});
 await page.locator('#load').click();
 const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(restored.regions.find(site=>site.id==='roma').construction?.buildingId,'drain');
 assert.equal(await page.locator('#turn-date').innerText(),savedDate);
 const initialLanguage=await page.locator('html').getAttribute('lang');
 await page.locator('#language').click();
 const switchedLanguage=await page.locator('html').getAttribute('lang');
 assert.deepEqual(new Set([initialLanguage,switchedLanguage]),new Set(['en','zh-CN']));
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),initialLanguage);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({turn:saved.month,construction:saved.regions.find(site=>site.id==='roma').construction,treasury:saved.factions.senate.treasury,errors,missing}));
}finally{await browser.close()}
