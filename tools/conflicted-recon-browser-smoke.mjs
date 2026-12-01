// Import a state produced by actual probe and scout orders, then fight through the atlas UI.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {probePositions,sendScouts,advanceRecon,reconReports} from '../reconnaissance.js';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const campaign=newGrandGame('senate');
campaign.armies.find(unit=>unit.id==='pompey').region='italiaN';
campaign.reconSeed=7;
assert.equal(probePositions(campaign,'italy','cisalpine').ok,true);
assert.equal(sendScouts(campaign,'pompey','cisalpine').ok,true);
campaign.month=2;advanceRecon(campaign);
assert.deepEqual(reconReports(campaign,'senate','cisalpine').map(report=>report.confidence),['disputed','disputed']);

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
 const response=await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 assert.equal(response.status(),200);
 await page.locator('#start-free').click();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.locator('#upload-save-file').setInputFiles({name:'conflicted-recon.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(campaign))});
 await page.waitForFunction(()=>document.querySelector('#selection-title')?.textContent==='Save imported');
 await page.locator('[data-army="italy"]').first().evaluate(element=>element.click());
 await page.locator('#lab-orders select').selectOption('cisalpine');
 await page.locator('#lab-orders button').click();
 assert.equal(await page.locator('.intel-comparison').getAttribute('open'),'','disputed reports should be expanded before an attack');
 const briefing=await page.locator('.prebattle-intel').innerText();
 assert.match(briefing,/1,500–6,500/);assert.match(briefing,/10,500–20,500/);
 assert.match(briefing,/Conflicting/);assert.match(briefing,/High uncertainty/);
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'conflicting intelligence must not overflow a phone screen');
 assert.equal(await page.locator('#attack-anyway').isVisible(),true);
 await page.locator('#attack-anyway').click();
 await page.locator('#advance').click();
 await page.locator('#recent-battle').waitFor({state:'attached'});
 if(!await page.locator('#recent-battle').isVisible())await page.locator('#brief-toggle').click();
 await page.locator('#recent-battle').click();
 let review=await page.locator('.after-action').innerText();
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
 console.log(JSON.stringify({base,conflictingReports:2,battles:1,englishAndChinese:true,mobile:true,saveReload:true,errors,missing}));
}finally{await browser.close()}
