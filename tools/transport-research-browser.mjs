import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const {width,lang} of [{width:1440,lang:'en'},{width:390,lang:'zh'}]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('https://**/*',route=>route.abort());
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(language=>localStorage.setItem('spqr-lang',language),lang);
  const game=newGrandGame('caesar');
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:75000});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'opening.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  if(width<700)await page.locator('#mobile-menu').click();
  await page.locator('#development').click();
  await page.locator('[data-dev-branch="material"]').click();
  const card=page.locator('#tech-military-transport-organization');
  const impact=card.locator('.dev-lift');
  if(!await impact.isVisible())await card.locator('.dev-node-toggle').click();
  await impact.locator('summary').click();
  assert.match(await impact.innerText(),lang==='zh'?/拉文纳[\s\S]*6,000 → 7,200[\s\S]*第十三军团[\s\S]*安科纳/:/Ravenna[\s\S]*6,000 → 7,200[\s\S]*Legio XIII[\s\S]*Ancona/);
  assert.ok(await impact.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await impact.screenshot({path:resolve(root,'outputs/transport-'+lang+'.png')});
  const click=sel=>page.locator(sel).evaluate(el=>el.click());
  const snapshot=async()=>{
   await click('#save');
   return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
  };
  await click('[data-research="military-transport-organization"]');
  const paid=await snapshot();
  assert.equal(paid.factions.caesar.treasury,game.factions.caesar.treasury-26);
  for(let i=0;i<4;i++){
   await click('#advance');
   if(i===1){await snapshot();await click('#load')}
  }
  const ready=await snapshot();
  assert.ok(ready.development.caesar.knownMaterial.includes('military-transport-organization'));
  await click('#load');
  await page.locator('[data-army="xiii"]').first().evaluate(el=>el.click());
  await page.locator('#lab-orders select').selectOption('t013');
  await click('#lab-orders button');
  await click('#attack-anyway');
  const ordered=await snapshot(),movement=ordered.armies.find(a=>a.id==='xiii').move;
  assert.equal(movement.transportFleetId,'caesar-adriatic');
  assert.equal(movement.to,'t013');
  assert.equal(ready.factions.caesar.treasury-ordered.factions.caesar.treasury,8);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log({lang,width,months:4,paid:26,fare:8,convoy:movement.transportFleetId,beforeFare:ready.factions.caesar.treasury});
  await page.close();
 }
}finally{await browser.close()}
