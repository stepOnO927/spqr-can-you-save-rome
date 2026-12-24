// Import a state produced by actual probe and scout orders, then fight through the atlas UI.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {probePositions,sendScouts,advanceRecon,reconReports} from '../reconnaissance.js';

import {marchFixture} from './march-fixture.mjs';
const march=process.argv.includes('--march');
const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const campaign=newGrandGame('senate');

const crossEra=process.env.SPQR_RECON_CROSS_ERA==='1';
if(march)marchFixture(campaign);
else{
 campaign.armies.find(unit=>unit.id==='pompey').region='italiaN';
if(crossEra)Object.assign(campaign,{year:-1,month:12});
campaign.reconSeed=7;
assert.equal(probePositions(campaign,'italy','cisalpine').ok,true);
assert.equal(sendScouts(campaign,'pompey','cisalpine').ok,true);
if(crossEra)Object.assign(campaign,{year:1,month:1});
else campaign.month=2;
advanceRecon(campaign);
assert.deepEqual(reconReports(campaign,'senate','cisalpine').map(report=>report.confidence),['disputed','disputed']);
// Optional stress fixture. Keep the real scout and probe reports below
// the four-card cutoff and insert broad, overlapping battle estimates.
if(process.argv.includes('--wide')){
 const sample=campaign.militaryRecon.find(r=>r.source==='scouts');
 campaign.militaryRecon.unshift(...Array.from({length:4},()=>({...sample,source:'battle',min:1000,max:22000})));
 assert.equal(reconReports(campaign,'senate','cisalpine')[0].confidence,'disputed');
}
campaign.factions.senate.food=-3;campaign.factions.senate.treasury=-2;

}
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.setDefaultTimeout(30000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 const response=await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
 assert.equal(response.status(),200);
 await page.locator('#start-free').click();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.locator('#upload-save-file').setInputFiles({name:'conflicted-recon.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(campaign))});
 await page.waitForFunction(()=>document.querySelector('#selection-title')?.textContent==='Save imported');
 await page.locator('[data-army="italy"]').first().evaluate(element=>element.click());
 await page.locator('#lab-orders select').selectOption('cisalpine');
 await page.locator('#lab-orders button').click();
 if(march){
  const intel=await page.locator('.prebattle-intel').innerText();
  assert.doesNotMatch(intel,/4,000–6,000|21,000–24,000/);
  await page.locator('#attack-anyway').click();
  for(let i=1;i<=4;i++){
   const old=await page.locator('#turn-date').innerText();
   await page.locator('#advance').click();
   await page.waitForFunction(date=>document.querySelector('#turn-date').innerText!==date,old);
   if(i===2){
    await page.locator('#save').click();
    await page.locator('#load').click();
   }
  }
  if(!await page.locator('#recent-battle').isVisible())await page.locator('#brief-toggle').click();
  await page.locator('#recent-battle').click();
  const review=await page.locator('.after-action').innerText();
  assert.match(review,/Order issued.*planned travel 4 months.*Received on the march.*4,000–6,000/is);
  assert.doesNotMatch(review,/21,000–24,000/);
  await page.locator('#language').click();
  await page.setViewportSize({width:390,height:844});
  const chinese=await page.locator('.after-action').innerText();
  assert.match(chinese,/下令日期.*预计行军 4 个月.*行军途中收到.*4,000–6,000/s);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('.after-action h4').nth(1).scrollIntoViewIfNeeded();
  await mkdir(resolve(root,'outputs','conflicted-recon'),{recursive:true});
  await page.screenshot({path:resolve(root,'outputs','conflicted-recon','march-zh.png')});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({base,march,months:4,reload:true,bilingual:true,errors,missing}));
 }else{
 assert.equal(await page.locator('.intel-comparison').getAttribute('open'),'','disputed reports should be expanded before an attack');
 const briefing=await page.locator('.prebattle-intel').innerText();
 assert.match(briefing,/1,500–6,500/);assert.match(briefing,/10,500–20,500/);
 if(crossEra)assert.ok(briefing.includes('12/1 BCE / 1/1 CE')&&briefing.includes('1 month'),briefing);
 assert.match(briefing,/Conflicting/);assert.match(briefing,/High uncertainty/);
 assert.match(briefing,/Campaign supply warning/);assert.match(briefing,/food is already below zero/);assert.match(briefing,/Treasury is already below zero/);
 assert.match(briefing,/Commander \/ local supply\s+[^\n]+\/ 100%/);
 assert.match(briefing,/National food combat factor\s+65%/);
 await page.locator('#language').click();
 const chineseBriefing=await page.locator('.prebattle-intel').innerText();
 if(crossEra)assert.ok(chineseBriefing.includes('公元前1年12月 / 公元1年1月')&&chineseBriefing.includes('1 月'),chineseBriefing);
 assert.match(chineseBriefing,/战役供给预警/);assert.match(chineseBriefing,/存粮已低于零/);assert.match(chineseBriefing,/国库已低于零/);
 assert.match(chineseBriefing,/指挥官／当地补给\s+[^\n]+\/ 100%/);
 assert.match(chineseBriefing,/全国粮食战力系数\s+65%/);
 await page.locator('#language').click();
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'conflicting intelligence must not overflow a phone screen');
 assert.equal(await page.locator('#attack-anyway').isVisible(),true);
 await page.locator('#attack-anyway').click();
 await page.locator('#advance').click();
 await page.locator('#recent-battle').waitFor({state:'attached'});
 if(!await page.locator('#recent-battle').isVisible())await page.locator('#brief-toggle').click();
 await page.locator('#recent-battle').click();
 let review=await page.locator('.after-action').innerText();
 if(crossEra)assert.doesNotMatch(review,/Prebattle intelligence was old/);
 assert.match(review,/same-month reports conflicted/);
 assert.match(review,/1,500–6,500/);assert.match(review,/10,500–20,500/);
 await page.locator('#mobile-menu').click();
 await page.locator('#save').click();
 if(!await page.locator('#load').isVisible())await page.locator('#mobile-menu').click();
 await page.locator('#load').click();
 if(!await page.locator('#recent-battle').isVisible())await page.locator('#brief-toggle').click();
 await page.locator('#recent-battle').click();
 review=await page.locator('.after-action').innerText();
 assert.match(review,/same-month reports conflicted/);
 await page.locator('#language').click();
 review=await page.locator('.after-action').innerText();
 assert.match(review,/互相矛盾的同月报告/);
 assert.match(review,/1,500–6,500/);assert.match(review,/10,500–20,500/);
 await page.locator('.after-action h4').first().scrollIntoViewIfNeeded();
 const heading=await page.locator('.after-action h4').first().boundingBox();
 assert.ok(heading&&heading.y>=0&&heading.y<844,'the mobile after-action review must be reachable by scrolling');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 await mkdir(resolve(root,'outputs','conflicted-recon'),{recursive:true});
 await page.screenshot({path:resolve(root,'outputs','conflicted-recon','review-zh.png')});
 console.log(JSON.stringify({base,crossEra,conflictingReports:2,battles:1,englishAndChinese:true,mobile:true,saveReload:true,errors,missing}));
 }
}finally{await browser.close()}
