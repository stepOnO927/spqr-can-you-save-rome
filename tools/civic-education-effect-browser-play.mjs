// Pay for the Civic Education idea in both languages, then compare the same
// saved campaign with and without the equipped policy.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget} from '../engine.js';
import {researchTerms,researchInnovation} from '../development.js';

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
  await page.locator('[data-research="rhetorical-education"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await page.locator('[data-research="civic-education"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="civic-education"]').click();
  const card=await page.locator('#tech-civic-education').innerText();
  assert.match(card,language==='zh'?/稳定度 \/ 月 \+1[\s\S]*全国每项研究费用 −2¤[\s\S]*维护费 \/ 月 \+2/:/Stability \/ month \+1[\s\S]*Cost of each research project nationwide −2¤[\s\S]*Upkeep \/ month \+2/);
  await page.locator('[data-adopt-idea="civic-education"]').first().click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  assert.match(await page.locator('.dev-category').nth(4).locator('.dev-slot').first().innerText(),language==='zh'?/公民教育/:/Civic Education/);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.slots.culture[0],'civic-education');
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.culture[0]=null;
  const activeBudget=nationalBudget(active,'senate'),controlBudget=nationalBudget(control,'senate');
  assert.equal(activeBudget.ideaUpkeep-controlBudget.ideaUpkeep,2);
  assert.equal(activeBudget.projectedNet-controlBudget.projectedNet,-2);
  assert.equal(activeBudget.stability-controlBudget.stability,1);
  const results=[];
  for(const [branch,id] of [['material','road-milestones'],['idea','frontier-defense']]){
   const withIdea=upgradeSave(structuredClone(active)),withoutIdea=upgradeSave(structuredClone(control));
   const withTerms=researchTerms(withIdea,'senate',branch,id),withoutTerms=researchTerms(withoutIdea,'senate',branch,id);
   assert.equal(withoutTerms.cost-withTerms.cost,2);
   assert.equal(withoutTerms.months,withTerms.months);
   const beforeGap=withIdea.factions.senate.treasury-withoutIdea.factions.senate.treasury;
   assert.equal(researchInnovation(withIdea,'senate',branch,id).ok,true);
   assert.equal(researchInnovation(withoutIdea,'senate',branch,id).ok,true);
   assert.equal(withIdea.factions.senate.treasury-withoutIdea.factions.senate.treasury-beforeGap,2);
   results.push({branch,id,withoutCost:withoutTerms.cost,withCost:withTerms.cost});
  }
  tick(active);tick(control);
  assert.equal(active.factions.senate.treasury-control.factions.senate.treasury,-2);
  assert.equal(active.factions.senate.stability-control.factions.senate.stability,1);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,results,monthlyUpkeepDifference:2,stabilityDifference:1,saveReload:true,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
