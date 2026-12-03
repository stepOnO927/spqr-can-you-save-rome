// Pay for Commercial Agreements in the campaign UI, then compare its two
// economic entries and Improve Relations bonus against an unequipped save.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,diplomacy,relation,isWar,nationalBudget} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const [language,width] of [['en',1440],['zh',390]]){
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
  await page.locator('[data-research="diplomatic-accommodation"]').click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  await page.locator('[data-research="commercial-agreements"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="commercial-agreements"]').click();
  const card=await page.locator('#tech-commercial-agreements').innerText();
  assert.match(card,language==='zh'?/付费改善关系命令额外收益 \+3[\s\S]*国库 \/ 月 \+1[\s\S]*维护费 \/ 月 \+1/:/Bonus to paid Improve Relations order \+3[\s\S]*Treasury \/ month \+1[\s\S]*Upkeep \/ month \+1/);
  await page.locator('[data-adopt-idea="commercial-agreements"]').first().click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  assert.match(await page.locator('.dev-category').nth(2).locator('.dev-slot').first().innerText(),language==='zh'?/商业协定/:/Commercial Agreements/);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.ok(saved.development.senate.knownIdeas.includes('diplomatic-accommodation'));
  assert.equal(saved.development.senate.slots.diplomacy[0],'commercial-agreements');
  const active=upgradeSave(JSON.parse(JSON.stringify(saved))),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.diplomacy[0]=null;
  const withBudget=nationalBudget(active,'senate'),withoutBudget=nationalBudget(control,'senate');
  assert.equal(withBudget.ideaIncome-withoutBudget.ideaIncome,1);
  assert.equal(withBudget.ideaUpkeep-withoutBudget.ideaUpkeep,1);
  assert.equal(withBudget.projectedNet-withoutBudget.projectedNet,0);
  const target=Object.keys(active.factions).find(id=>id!=='senate'&&id!=='rebels'&&!isWar(active,'senate',id)&&relation(active,'senate',id)<65);
  assert.ok(target);
  assert.equal(diplomacy(active,'senate',target,'improve'),true);
  assert.equal(diplomacy(control,'senate',target,'improve'),true);
  assert.equal(relation(active,'senate',target)-relation(control,'senate',target),3);
  assert.equal(active.factions.senate.treasury,control.factions.senate.treasury);
  for(let month=0;month<3;month++){
   tick(active);tick(control);
   assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,0);
   assert.equal(active.factions.senate.treasury,control.factions.senate.treasury);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,target,improveBonus:3,ideaIncome:1,ideaUpkeep:1,netMonthlyTreasury:0,saveReload:true,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
