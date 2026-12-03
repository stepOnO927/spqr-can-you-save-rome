// Pay for provincial tax review in both languages, then compare its high-tax
// effect with an otherwise identical saved campaign.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget,setTax} from '../engine.js';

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
  assert.match(await page.locator('#tech-provincial-tax-review').innerText(),language==='zh'?/按当前领土：\d+ 处符合条件/:/At current holdings: \d+ eligible territories/);
  await page.locator('[data-research="provincial-tax-review"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="provincial-tax-review"]').click();
  const card=await page.locator('#tech-provincial-tax-review').innerText();
  assert.match(card,language==='zh'?/行政融合度≥65且实行高税时[\s\S]*每12处受益领土/:/With high taxes and integration ≥65[\s\S]*per 12 eligible territories/);
  assert.match(card,language==='zh'?/预计复核费 0¤／月/:/projected review expense is 0¤\/month/);
  await page.locator('[data-adopt-idea="provincial-tax-review"]').first().click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  await page.locator('[data-tab="government"]').click();
  await page.locator('[data-tax="high"]').click();
  assert.match(await page.locator('[data-tax="high"]').getAttribute('class'),/active/);
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="provincial-tax-review"]').click();
  const highTaxCard=await page.locator('#tech-provincial-tax-review').innerText();
  assert.match(highTaxCard,language==='zh'?/预计复核费 6¤／月/:/projected review expense is 6¤\/month/);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.slots.government[0],'provincial-tax-review');
  assert.equal(saved.factions.senate.tax,'high');
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.government[0]=null;
  const eligible=active.regions.filter(r=>r.owner==='senate'&&(r.integration??60)>=65);
  assert.ok(eligible.length>0);
  const reviewExpense=Math.ceil(eligible.length/12);
  const withBudget=nationalBudget(active,'senate'),withoutBudget=nationalBudget(control,'senate');
  assert.equal(withBudget.ideaUpkeep-withoutBudget.ideaUpkeep,2);
  assert.equal(withBudget.reviewExpense,reviewExpense);
  assert.equal(withBudget.projectedNet-withoutBudget.projectedNet,-2-reviewExpense);
  const target=eligible.find(r=>r.loyalty<95&&(r.civicSatisfaction??r.loyalty)<95);
  assert.ok(target);
  const beforeCash=active.factions.senate.treasury-control.factions.senate.treasury;
  tick(active);tick(control);
  const current=active.regions.find(r=>r.id===target.id),baseline=control.regions.find(r=>r.id===target.id);
  assert.equal(current.loyalty-baseline.loyalty,1);
  assert.equal(current.civicSatisfaction-baseline.civicSatisfaction,1);
  assert.equal(active.factions.senate.treasury-control.factions.senate.treasury, beforeCash-2-reviewExpense);
  for(const state of [active,control])assert.equal(setTax(state,'senate','normal'),true);
  assert.equal(nationalBudget(active,'senate').reviewExpense,0);
  assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,-2);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,eligible:eligible.length,reviewExpense,target:target.id,highTaxLoyaltyBonus:1,highTaxSatisfactionBonus:1,normalTaxReviewExpense:0,saveReload:true,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
