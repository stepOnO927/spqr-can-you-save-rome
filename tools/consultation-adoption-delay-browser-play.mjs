// Pay for a consultation idea through the UI, then compare actual adoption
// duration against an otherwise identical unequipped campaign save.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,diplomacy,relation,isWar} from '../engine.js';
import {ideaAdoptionPlan,adoptIdea} from '../development.js';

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
  await page.locator('[data-research="senatorial-consultation"]').click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="senatorial-consultation"]').click();
  const card=await page.locator('#tech-senatorial-consultation').innerText();
  assert.match(card,language==='zh'?/国家理念装配时间（月） \+1/:/National idea adoption time \(months\) \+1/);
  const assemblyCard=await page.locator('#tech-achaean-assembly-practice').innerText();
  assert.match(assemblyCard,language==='zh'?/国家理念装配时间（月） \+1/:/National idea adoption time \(months\) \+1/);
  await page.locator('[data-adopt-idea="senatorial-consultation"]').first().click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  await page.locator('[data-tab="development"]').click();
  await page.locator('[data-dev-branch="idea"]').click();
  await page.locator('[data-research="diplomatic-accommodation"]').click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.slots.government[0],'senatorial-consultation');
  assert.ok(saved.development.senate.knownIdeas.includes('diplomatic-accommodation'));
  const withConsultation=upgradeSave(structuredClone(saved)),withoutConsultation=upgradeSave(structuredClone(saved));
  withoutConsultation.development.senate.slots.government[0]=null;
  const withPlan=ideaAdoptionPlan(withConsultation,'senate','diplomatic-accommodation',0);
  const withoutPlan=ideaAdoptionPlan(withoutConsultation,'senate','diplomatic-accommodation',0);
  assert.equal(withPlan.ok,true);assert.equal(withoutPlan.ok,true);
  assert.equal(withPlan.months,withoutPlan.months+1);
  assert.equal(withPlan.cost,withoutPlan.cost);
  assert.equal(adoptIdea(withConsultation,'senate','diplomatic-accommodation',0).ok,true);
  assert.equal(adoptIdea(withoutConsultation,'senate','diplomatic-accommodation',0).ok,true);
  for(let month=0;month<withoutPlan.months;month++){tick(withConsultation);tick(withoutConsultation)}
  assert.equal(withoutConsultation.development.senate.slots.diplomacy[0],'diplomatic-accommodation');
  assert.equal(withConsultation.development.senate.slots.diplomacy[0],null);
  const reloaded=upgradeSave(JSON.parse(JSON.stringify(withConsultation)));
  tick(reloaded);
  assert.equal(reloaded.development.senate.slots.diplomacy[0],'diplomatic-accommodation');
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="diplomatic-accommodation"]').click();
  const diplomacyCard=await page.locator('#tech-diplomatic-accommodation').innerText();
  assert.match(diplomacyCard,language==='zh'?/付费改善关系命令额外收益 \+5/:/Bonus to paid Improve Relations order \+5/);
  await page.locator('[data-adopt-idea="diplomatic-accommodation"]').first().click();
  for(let month=0;month<withPlan.months;month++)await page.locator('#step').click();
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('2'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const withDiplomacy=upgradeSave(await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2'))));
  assert.equal(withDiplomacy.development.senate.slots.diplomacy[0],'diplomatic-accommodation');
  const withoutDiplomacy=upgradeSave(structuredClone(withDiplomacy));
  withoutDiplomacy.development.senate.slots.diplomacy[0]=null;
  const target=Object.keys(withDiplomacy.factions).find(id=>id!=='senate'&&id!=='rebels'&&!isWar(withDiplomacy,'senate',id)&&relation(withDiplomacy,'senate',id)<70);
  assert.ok(target);
  assert.equal(diplomacy(withDiplomacy,'senate',target,'improve'),true);
  assert.equal(diplomacy(withoutDiplomacy,'senate',target,'improve'),true);
  assert.equal(relation(withDiplomacy,'senate',target)-relation(withoutDiplomacy,'senate',target),5);
  assert.equal(withDiplomacy.factions.senate.treasury,withoutDiplomacy.factions.senate.treasury);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,withoutConsultationMonths:withoutPlan.months,withConsultationMonths:withPlan.months,paidCost:withPlan.cost,delayedAdoptionSurvivesReload:true,paidImproveRelationsTarget:target,accommodationBonus:5,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
