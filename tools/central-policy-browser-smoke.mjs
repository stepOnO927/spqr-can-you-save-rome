// Browser check for the Centralized Administration balance and save migration.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const state=newGrandGame('senate');
state.development.senate.knownIdeas.push('central-administration');
state.development.senate.slots.government[0]='central-administration';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('dialog',dialog=>dialog.accept('1'));
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname;
  const file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(campaign=>{
  localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(campaign));
 },state);
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 await page.locator('[data-tab="ideas"]').click();
 const effects=page.locator('.dev-effects').first();
 assert.match(await effects.innerText(),/Treasury \/ month \+2/);
 assert.match(await effects.innerText(),/Territories outside the court’s home culture: loyalty \/ year end −1/);
 assert.doesNotMatch(await effects.innerText(),/Loyalty in each owned territory \/ quarter −1/);
 await page.locator('#new').click();
 await page.locator('.setup-saves [data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.development.senate.slots.government[0],'central-administration');
 const initialMonth=saved.month;
 await page.locator('#step').click();
 await page.locator('#new').click();
 await page.locator('.setup-saves [data-slot="load"]').click();
 const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 assert.equal(restored.month,initialMonth);
 assert.equal(restored.development.senate.slots.government[0],'central-administration');
 await page.locator('#lang').click();
 const chinese=page.locator('.dev-effects').first();
 assert.match(await chinese.innerText(),/国库 \/ 月 \+2/);
 assert.match(await chinese.innerText(),/非本国文化辖区：忠诚 \/ 年末 −1/);
 assert.doesNotMatch(await chinese.innerText(),/各辖区忠诚 \/ 季 −1/);
 assert.deepEqual(errors,[]);
 console.log('Central policy browser: English and Chinese effects, manual save/load, and page errors passed.');
}finally{await browser.close()}
