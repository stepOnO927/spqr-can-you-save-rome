// Play the paid prerequisite and adoption through the real campaign UI, then
// compare the next month with the same saved state without the active idea.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget,recruit} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const [language,width] of [['en',1440],['zh',390]].filter(([language])=>!process.env.SPQR_RESERVE_LANG||process.env.SPQR_RESERVE_LANG===language)){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  await page.evaluate(value=>localStorage.setItem('spqr-lang',value),language);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#entry-continue').click();
  await page.locator('#new').click();
  await page.locator('#faction-choice').selectOption('senate');
  await page.locator('#start-campaign').click();
  await page.locator('[data-tab="development"]').click();
  await page.locator('[data-dev-branch="idea"]').click();
  if(width<700)await page.locator('#tech-legion-training .dev-node-toggle').click();
  await page.locator('[data-research="legion-training"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  if(width<700)await page.locator('#tech-reserve-mobilization .dev-node-toggle').click();
  await page.locator('[data-research="reserve-mobilization"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="reserve-mobilization"]').click();
  const card=await page.locator('#tech-reserve-mobilization').innerText();
  assert.match(card,language==='zh'?/兵源 \/ 月 \+120[\s\S]*全国新征军队的初始士气 \+10[\s\S]*维护费 \/ 月 \+2/:/Manpower \/ month \+120[\s\S]*Starting morale for newly raised armies nationwide \+10[\s\S]*Upkeep \/ month \+2/);
  await page.locator('[data-adopt-idea="reserve-mobilization"]').first().click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  assert.match(await page.locator('.dev-slot').first().innerText(),language==='zh'?/预备役动员/:/Reserve Mobilization/);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  if(process.env.SPQR_RESERVE_SAVE_PATH&&language==='en')await writeFile(resolve(root,process.env.SPQR_RESERVE_SAVE_PATH),JSON.stringify(saved));
  assert.equal(saved.player,'senate');
  assert.ok(saved.development.senate.knownIdeas.includes('legion-training'));
  assert.equal(saved.development.senate.slots.military[0],'reserve-mobilization');
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.military[0]=null;
  const withBudget=nationalBudget(active,'senate'),withoutBudget=nationalBudget(control,'senate');
  assert.equal(withBudget.manpowerNet-withoutBudget.manpowerNet,120);
  assert.equal(withBudget.projectedNet-withoutBudget.projectedNet,-2);
  assert.equal(withBudget.stability-withoutBudget.stability,0);
  tick(active);tick(control);
  assert.equal(active.factions.senate.manpower-control.factions.senate.manpower,120);
  assert.equal(active.factions.senate.treasury-control.factions.senate.treasury,-2);
  assert.equal(active.factions.senate.stability-control.factions.senate.stability,0);
  const site=active.regions.find(r=>r.owner==='senate').id;
  assert.equal(recruit(active,site,'senate'),true);
  assert.equal(recruit(control,site,'senate'),true);
  const moraleDifference=active.armies.at(-1).morale-control.armies.at(-1).morale;
  assert.equal(moraleDifference,10);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,month:saved.month,manpowerDifference:120,treasuryForecastDifference:-2,stabilityForecastDifference:0,nextMonthManpowerDifference:active.factions.senate.manpower-control.factions.senate.manpower,nextMonthTreasuryDifference:active.factions.senate.treasury-control.factions.senate.treasury,nextMonthStabilityDifference:active.factions.senate.stability-control.factions.senate.stability,recruitMoraleDifference:moraleDifference,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
