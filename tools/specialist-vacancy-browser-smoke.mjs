import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame,recruitFigure} from '../engine.js';
import {advanceFigures} from '../great-figures.js';

const root=resolve(import.meta.dirname,'..');
const state=newGrandGame('senate'),first=recruitFigure(state,'senate','cato');
assert.equal(first.ok,true);
for(let i=0;i<first.months;i++)advanceFigures(state);
assert.equal(state.greatFigures.assignments.senate.statesman,'cato');
state.world.characters.cato.alive=false;
state.world.characters.lepidus.faction='senate';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#upload-save-file').setInputFiles({name:'senate-vacancy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 await page.locator('#mobile-menu').click();
 await page.locator('#development').click();
 async function checkDetails(zh){
  const details=page.locator('.dev-specialty');
  assert.equal(await details.count(),7);
  for(const card of await details.all()){
   await card.locator('summary').click();
   assert.ok(await card.locator('a').isVisible());
   assert.match(await card.locator('a').getAttribute('href'),/^https:\/\//);
   assert.match(await card.innerText(),zh?/最多节省/:/saves up to/);
   assert.equal(await card.evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
  }
  const scholar=page.locator('.dev-figure-person').filter({has:page.locator('[data-recruit-figure="varro"]')});
  assert.match(await scholar.innerText(),zh?/谷物加工/:/Grain Processing/);
  assert.doesNotMatch(await scholar.innerText(),/道路修筑|Road Building/);
 }
 await checkDetails(false);
 const military=page.locator('[data-recruit-figure="labienus"]');
 const alternate=page.locator('.dev-figure-person').filter({has:page.locator('[data-recruit-figure="antony"]')});
 await military.click();
 assert.equal(await alternate.locator('button').isDisabled(),true);
 assert.match(await alternate.innerText(),/Post reserved/);
 const replacement=page.locator('.dev-figure-person').filter({has:page.locator('[data-recruit-figure="lepidus"]')});
 assert.match(await replacement.innerText(),/Available for appointment/);
 assert.equal(await replacement.locator('button').isEnabled(),true);
 await page.locator('#language').click();
 await checkDetails(true);
 assert.match(await replacement.innerText(),/可任命/);
 assert.match(await alternate.innerText(),/职位已预留/);
 assert.match(await page.locator('.dev-figure-person').filter({has:military}).innerText(),/个月行程.*→/);
 const before=state.factions.senate.treasury;
 await replacement.locator('button').click();
 await page.locator('#mobile-menu').click();
 await page.locator('#save').click();
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(before-after.factions.senate.treasury,40);
 assert.equal(after.greatFigures.journeys.length,2);
 assert.equal(after.greatFigures.assignments.senate.statesman,undefined);
 assert.equal(after.greatFigures.journeys.filter(j=>j.id==='lepidus').length,1);
 await page.reload({waitUntil:'domcontentloaded'});
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.greatFigures.journeys.filter(j=>j.id==='lepidus').length,1);
 assert.equal(saved.factions.senate.treasury,after.factions.senate.treasury);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Dead specialist vacancy: English/Chinese phone appointment, exact cost and reload PASS');
}finally{await browser.close()}
