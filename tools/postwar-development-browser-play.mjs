// Continue a genuinely won but unfinalized Senate campaign through the UI.
// Generate the source save with SPQR_ACTIVE_EXPORT_SAVE=1 and the matching
// Veteran/navy 12-month senate-active-browser-play route.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {tick,upgradeSave} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const savePath=process.env.SPQR_POSTWAR_SAVE||resolve(root,'outputs/senate-active-browser/postwar-unfinalized.json');
const source=JSON.parse(await readFile(savePath,'utf8'));
const months=Number(process.env.SPQR_POSTWAR_MONTHS||36);
const secondBuilding=process.env.SPQR_POSTWAR_SECOND_BUILDING||'workshop';
assert.ok(Number.isInteger(months)&&months>=20&&months<=120);
assert.ok(['workshop','road'].includes(secondBuilding));
assert.equal(source.player,'senate');
assert.equal(source.campaignOutcome?.winner,'senate');
assert.ok(!source.terminalResult&&!source.campaignEnded);
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
const snapshot=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
const advance=async()=>{const before=await page.locator('#turn-date').innerText();await page.locator('#advance').click();await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before,{timeout:30000});if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click()};
let advanced=0;
const advanceMonths=async count=>{for(let i=0;i<count;i++){await advance();advanced++}};
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#upload-save-file').setInputFiles({name:'postwar-unfinalized.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 assert.match(await page.locator('#situation').innerText(),/POSTWAR SITUATION/);
 const opening=await snapshot();
 await page.locator('#development').click();
 const craft=page.locator('[data-research="craft-workshops"]');
 assert.equal(await craft.count(),1);
 assert.equal(await craft.isDisabled(),false);
 await craft.evaluate(button=>button.click());
 const started=await snapshot();
 assert.equal(started.development.senate.research?.id,'craft-workshops');
 await advanceMonths(4);
 const researched=await snapshot();
 assert.ok(researched.development.senate.knownMaterial.includes('craft-workshops'));
 const choices=[];
 for(const id of ['roma','t014','italiaS','italiaN','t111']){
  if(researched.regions.find(r=>r.id===id)?.owner!=='senate')continue;
  await page.locator(`.grand-site[data-site="${id}"]`).evaluate(el=>el.click());
  const button=page.locator('[data-build="workshop"]');
  choices.push({id,exists:await button.count(),enabled:await button.count()?await button.isEnabled():false,detail:(await page.locator('#command-detail').innerText()).slice(-900)});
 }
 assert.ok(choices.find(choice=>choice.id==='roma'&&choice.enabled),'Rome must offer a paid workshop in this continuing campaign');
 await page.locator('.grand-site[data-site="roma"]').evaluate(el=>el.click());
 await page.locator('[data-build="workshop"]').click();
 const firstProject=await snapshot();
 assert.equal(firstProject.regions.find(r=>r.id==='roma').construction?.buildingId,'workshop');
 await advanceMonths(4);
 const firstBuilt=await snapshot();
 assert.ok(firstBuilt.regions.find(r=>r.id==='roma').buildings.includes('workshop'));
 await page.locator('#load').click();
 const reloaded=await snapshot();
 assert.ok(reloaded.regions.find(r=>r.id==='roma').buildings.includes('workshop'));
 await page.locator('#development').click();
 await page.locator('[data-dev-branch="idea"]').click();
 const works=page.locator('[data-research="public-works"]');
 assert.equal(await works.isDisabled(),false);
 await works.evaluate(button=>button.click());
 await advanceMonths(4);
 const worksKnown=await snapshot();
 assert.ok(worksKnown.development.senate.knownIdeas.includes('public-works'));
 await page.locator('#development').click();
 await page.locator('[data-dev-page="ideas"]').click();
 await page.locator('[data-select-idea="public-works"]').click();
 await page.locator('[data-adopt-idea="public-works"]').first().click();
 await advanceMonths(3);
 const adopted=await snapshot();
 assert.ok(Object.values(adopted.development.senate.slots).flat().includes('public-works'));
 await page.locator('.grand-site[data-site="t014"]').evaluate(el=>el.click());
 assert.equal(await page.locator(`[data-build="${secondBuilding}"]`).isDisabled(),false);
 await page.locator(`[data-build="${secondBuilding}"]`).click();
 await advanceMonths(4);
 const secondBuilt=await snapshot();
 assert.ok(secondBuilt.regions.find(r=>r.id==='t014').buildings.includes(secondBuilding));
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.locator('#load').click();
 const chineseReload=await snapshot();
 assert.ok(chineseReload.regions.find(r=>r.id==='t014').buildings.includes(secondBuilding));
 assert.ok(Object.values(chineseReload.development.senate.slots).flat().includes('public-works'));
 await page.locator('#language').click();
 await advanceMonths(months-advanced);
 const finished=await snapshot();
 const control=upgradeSave(structuredClone(source));
 for(let month=0;month<months;month++)tick(control);
 assert.deepEqual([finished.year,finished.month],[control.year,control.month]);
 assert.ok(!finished.terminalResult&&!finished.campaignEnded);
 if(secondBuilding==='road')assert.ok(finished.regions.find(r=>r.id==='t014').loyalty>control.regions.find(r=>r.id==='t014').loyalty,'a paid road must create local Public Works support');
 const summarize=s=>({year:s.year,month:s.month,treasury:s.factions.senate.treasury,food:s.factions.senate.food,stability:s.factions.senate.stability,territories:s.regions.filter(r=>r.owner==='senate').length,workshops:s.regions.filter(r=>r.owner==='senate').flatMap(r=>r.buildings).filter(id=>id==='workshop').length,roadAtT014:s.regions.find(r=>r.id==='t014').buildings.includes('road'),loyaltyAtT014:s.regions.find(r=>r.id==='t014').loyalty,ideas:Object.values(s.development.senate.slots).flat().filter(Boolean)});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({months,secondBuilding,opening:summarize(opening),started:started.development.senate.research,researched:{year:researched.year,month:researched.month,treasury:researched.factions.senate.treasury,known:researched.development.senate.knownMaterial},firstProject:firstProject.regions.find(r=>r.id==='roma').construction,choices:choices.map(({id,exists,enabled})=>({id,exists,enabled})),control:summarize(control),active:summarize(finished),errors,missing},null,2));
}finally{await browser.close()}
