import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const {width,lang} of [{width:1440,lang:'en'},{width:390,lang:'zh'}]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(language=>localStorage.setItem('spqr-lang',language),lang);
  const game=newGrandGame('senate');game.wars=[];game.factions.senate.treasury=500;
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'opening.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  if(width<700)await page.locator('#mobile-menu').click();
  await page.locator('#development').click();
  await page.locator('[data-dev-branch="material"]').click();
  const card=page.locator('#tech-improved-shipbuilding');
  const impact=card.locator('.dev-material-impact');
  if(!await impact.isVisible())await card.locator('.dev-node-toggle').click();
  assert.match(await impact.innerText(),lang==='zh'?/6 种工期缩短/:/6 of 6/);
  assert.match(await page.locator('#tech-military-transport-organization .dev-material-impact').textContent(),/6,000 → 7,200/);
  const click=sel=>page.locator(sel).evaluate(el=>el.click());
  const snapshot=async()=>{
   await click('#save');
   return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
  };
  await click('[data-research="improved-shipbuilding"]');
  const paid=await snapshot();
  assert.equal(paid.development.senate.research.id,'improved-shipbuilding');
  assert.equal(paid.factions.senate.treasury,473);
  for(let i=0;i<4;i++)await click('#advance');
  const ready=await snapshot();
  assert.ok(ready.development.senate.knownMaterial.includes('improved-shipbuilding'));
  await click('#load');
  await click('#naval');
  await page.locator('[data-naval-tab="yards"]').click();
  const select=page.locator('[data-ship-type="italiaS"]'),build=page.locator('[data-build-ship="italiaS"]'),quote=page.locator('[data-ship-quote="italiaS"]');
  await select.selectOption('quinquereme');
  assert.ok(await build.isDisabled());
  assert.match(await quote.innerText(),lang==='zh'?/需要重型海军装备/:/Requires Heavy Naval Equipment/);
  await select.selectOption('merchant');
  assert.match(await quote.innerText(),lang==='zh'?/2 个月.*改良造船/:/2 mo.*Improved shipbuilding/);
  assert.ok(await quote.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await build.click();
  const built=await snapshot();
  assert.equal(built.naval.queues.find(q=>q.port==='italiaS').remaining,2);
  assert.equal(ready.factions.senate.treasury-built.factions.senate.treasury,17);
  assert.equal(ready.factions.senate.manpower-built.factions.senate.manpower,45);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log({lang,width,months:2,paid:17,crew:45});
  await page.close();
 }
}finally{await browser.close()}
