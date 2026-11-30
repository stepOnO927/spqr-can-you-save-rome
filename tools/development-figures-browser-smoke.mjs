import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
for(const width of [1440,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}});
 const errors=[],missing=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
 await page.route('http://spqr.test/**',async route=>{const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));if(!file.startsWith(root+sep))return route.abort();const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}});
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#upload-save-file').setInputFiles({name:'senate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(newGrandGame('senate')))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 if(width<700)await page.locator('#mobile-menu').click();
 await page.locator('#development').click();
 await page.locator('.dev-category h3').filter({hasText:'Historical specialists'}).scrollIntoViewIfNeeded();
 assert.equal(await page.locator('.dev-figure-role').count(),5);
 assert.equal(await page.locator('.dev-figure-person').count(),7);
 assert.match(await page.locator('.dev-figure-person').filter({has:page.locator('[data-recruit-figure="antony"]')}).innerText(),/Diplomatic access unavailable/);
 await page.screenshot({path:resolve(root,`outputs/development-figures-current-${width}.png`)});
 await page.locator('#language').click();
 await page.locator('.dev-category h3').filter({hasText:'历史人物与专长'}).scrollIntoViewIfNeeded();
 assert.match(await page.locator('.dev-figure-person').filter({has:page.locator('[data-recruit-figure="antony"]')}).innerText(),/外交条件不足/);
 await page.screenshot({path:resolve(root,`outputs/development-figures-current-zh-${width}.png`)});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'the specialist panel must not create horizontal page overflow');
 if(width===1440){
  const appoint=page.locator('[data-recruit-figure="cato"]');
  assert.match(await appoint.innerText(),/任命 · 20¤/);
  await appoint.click();
  assert.equal(await page.locator('[data-recruit-figure="cato"]').isDisabled(),true);
  await page.locator('#save').click();
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.ok(state.greatFigures.journeys.some(journey=>journey.id==='cato'));
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 await page.close();
}
await browser.close();
console.log('Development specialist layout, bilingual status, appointment, save and three viewport widths passed.');
