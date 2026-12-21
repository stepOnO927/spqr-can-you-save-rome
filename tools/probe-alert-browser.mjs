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
  // A cash-poor Caesar uses probes in the March reconnaissance window.
  const game=newGrandGame('senate');
  game.year=-48;game.month=2;game.seed=1;game.reconSeed=2;
  game.factions.caesar.treasury=-50;
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'border-patrol.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  const click=async selector=>{
   if(width<600&&!await page.locator(selector).isVisible())await page.locator('#mobile-menu').click();
   await page.locator(selector).click();
  };
  await click('#advance');
  await click('#notifications');
  const alert=page.locator('.report-card').filter({hasText:lang==='zh'?'发现敌方试探':'Enemy probe detected'});
  await alert.first().waitFor();
  assert.equal(await alert.count(),1);
  assert.doesNotMatch(await alert.innerText(),/xiii|cisalpine|山南高卢|13,000/i);
  await alert.locator('[data-report-read]').click();
  await click('#save');
  await click('#load');
  await click('#notifications');
  assert.equal(await alert.count(),1);
  assert.equal(await alert.locator('[data-report-read]').count(),0);
  await click('#chronicle');
  await page.locator('[data-report-filter="type"]').selectOption('probeAlert');
  assert.equal(await page.locator('.monthly-briefing .report-card').filter({hasText:lang==='zh'?'发现敌方试探':'Enemy probe detected'}).count(),1);
  assert.equal(await alert.count(),2,'one briefing entry and one chronicle entry');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log({width,lang,detected:1,readAfterReload:true,briefing:true,chronicle:true});
  await page.close();
 }
}finally{await browser.close()}
