// Pay for the education idea in the campaign UI and check both research
// branches, monthly upkeep, and the same effects after a save reload.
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
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="rhetorical-education"]').click();
  const card=await page.locator('#tech-rhetorical-education').innerText();
  assert.match(card,language==='zh'?/全国每项研究费用 −4¤[\s\S]*维护费 \/ 月 \+2/:/Cost of each research project nationwide −4¤[\s\S]*Upkeep \/ month \+2/);
  await page.locator('[data-adopt-idea="rhetorical-education"]').first().click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  assert.match(await page.locator('.dev-category').nth(4).locator('.dev-slot').first().innerText(),language==='zh'?/希腊修辞教育/:/Greek Rhetorical Education/);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.slots.culture[0],'rhetorical-education');
  const active=upgradeSave(JSON.parse(JSON.stringify(saved))),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.culture[0]=null;
  assert.equal(nationalBudget(active,'senate').ideaUpkeep-nationalBudget(control,'senate').ideaUpkeep,2);
  assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,-2);
  const results=[];
  for(const [branch,id] of [['material','road-milestones'],['idea','civic-education']]){
   const withIdea=upgradeSave(structuredClone(active)),withoutIdea=upgradeSave(structuredClone(control));
   const withTerms=researchTerms(withIdea,'senate',branch,id),withoutTerms=researchTerms(withoutIdea,'senate',branch,id);
   assert.equal(withoutTerms.cost-withTerms.cost,4);
   assert.equal(withoutTerms.months,withTerms.months);
   const beforeGap=withIdea.factions.senate.treasury-withoutIdea.factions.senate.treasury;
   assert.equal(researchInnovation(withIdea,'senate',branch,id).ok,true);
   assert.equal(researchInnovation(withoutIdea,'senate',branch,id).ok,true);
   assert.equal(withIdea.factions.senate.treasury-withoutIdea.factions.senate.treasury-beforeGap,4);
   results.push({branch,id,withoutCost:withoutTerms.cost,withCost:withTerms.cost});
  }
  tick(active);tick(control);
  assert.equal(active.factions.senate.treasury-control.factions.senate.treasury,-2);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,results,monthlyUpkeepDifference:2,saveReload:true,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
