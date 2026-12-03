// Research and equip Tax Farming through the game, then compare identical
// campaign saves under normal, high and low taxes for actual settlement.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget} from '../engine.js';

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
  await page.locator('[data-research="tax-farming"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="tax-farming"]').click();
  const card=await page.locator('#tech-tax-farming').innerText();
  assert.match(card,language==='zh'?/每6处可征税[\s\S]*每季 −1/:/One contract per six taxable[\s\S]*quarterly/);
  await page.locator('[data-adopt-idea="tax-farming"]').first().click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  await page.locator('[data-tab="government"]').click();
  assert.match(await page.locator('.national-budget').innerText(),language==='zh'?/包税契约地区/:/contracted provinces/);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.slots.economy[0],'tax-farming');
  const scenarios=[];
  for(const tax of ['normal','high','low']){
   const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
   active.factions.senate.tax=tax;control.factions.senate.tax=tax;
   control.development.senate.slots.economy[0]=null;
   const eligible=active.regions.filter(r=>r.owner==='senate'&&r.tax>0&&(r.integration??60)>=45).map(r=>r.id);
   assert.ok(eligible.length>0);
   const activeBudget=nationalBudget(active,'senate'),controlBudget=nationalBudget(control,'senate');
   const income=tax==='low'?0:Math.min(3,Math.ceil(eligible.length/6));
   assert.equal(activeBudget.taxFarmingIncome,income);
   assert.equal(controlBudget.taxFarmingIncome,0);
   const contracts=activeBudget.taxFarmingRegionIds;
   assert.equal(contracts.length,income);
   assert.deepEqual(controlBudget.taxFarmingRegionIds,[]);
   const months=[];
   for(let step=0;step<3;step++){
    tick(active);tick(control);
    const shared=eligible.filter(id=>active.regions.find(r=>r.id===id)?.owner==='senate'&&control.regions.find(r=>r.id===id)?.owner==='senate');
    const differences=(ids,key)=>[...new Set(ids.map(id=>active.regions.find(r=>r.id===id)[key]-control.regions.find(r=>r.id===id)[key]))];
    const contracted=shared.filter(id=>contracts.includes(id)),other=shared.filter(id=>!contracts.includes(id));
    assert.equal(contracted.length,income);assert.ok(other.length>0);
    const expected=tax==='low'?0:tax==='high'?-(step+1):active.month%3===0?-1:0;
    assert.deepEqual(differences(contracted,'loyalty'),income?[expected]:[]);
    assert.deepEqual(differences(contracted,'civicSatisfaction'),income?[expected]:[]);
    assert.deepEqual(differences(other,'loyalty'),[0]);
    assert.deepEqual(differences(other,'civicSatisfaction'),[0]);
    months.push({month:active.month,contractedLoyalty:differences(contracted,'loyalty'),otherLoyalty:differences(other,'loyalty'),treasuryDifference:active.factions.senate.treasury-control.factions.senate.treasury});
   }
   scenarios.push({tax,eligible:eligible.length,contracts, income,months});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,scenarios,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
