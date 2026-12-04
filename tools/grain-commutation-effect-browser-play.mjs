// Fund the policy in the actual campaign UI, then compare a matched saved month.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget} from '../engine.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs/grain-commutation-effect');
await mkdir(output,{recursive:true});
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
  await page.locator('#faction-choice').selectOption('egypt');
  await page.locator('#start-campaign').click();
  const treasury=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')).factions.egypt.treasury);
  const openingTreasury=await treasury();
  await page.locator('[data-tab="development"]').click();
  await page.locator('[data-dev-branch="idea"]').click();
  await page.locator('[data-research="grain-dues-commutation"]').click();
  assert.equal(openingTreasury-await treasury(),24,'research must actually charge 24 treasury');
  for(let i=0;i<3;i++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="grain-dues-commutation"]').click();
  const card=await page.locator('#tech-grain-dues-commutation').innerText();
  for(const phrase of language==='zh'?['征粮折现协定','存粮≥35','每月最多+3国库','等量减少当月国家粮食收入']:['Requisition Grain Commutation','Stores ≥35','up to +3 treasury / month','Equal reduction in state food income'])assert.ok(card.includes(phrase),`${language}: missing ${phrase}`);
  const beforeAdoption=await treasury();
  await page.locator('[data-adopt-idea="grain-dues-commutation"]').first().click();
  assert.equal(beforeAdoption-await treasury(),13,'adoption must actually charge 13 treasury');
  for(let i=0;i<2;i++)await page.locator('#step').click();
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.player,'egypt');
  assert.equal(saved.development.egypt.slots.economy[0],'grain-dues-commutation');
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="load"]').click();
  if(!saved.grandMap)await page.locator('#keep-legacy').click();
  const reloaded=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
  assert.equal(reloaded.month,saved.month);
  assert.equal(reloaded.development.egypt.slots.economy[0],'grain-dues-commutation');
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.egypt.slots.economy[0]=null;
  const actual=nationalBudget(active,'egypt'),plain=nationalBudget(control,'egypt');
  assert.equal(actual.grainCommutation,3);
  assert.equal(plain.grainCommutation,0);
  assert.equal(actual.landNet-plain.landNet,3);
  assert.equal(actual.foodNet-plain.foodNet,-3);
  assert.equal(actual.projectedNet-plain.projectedNet,3);
  const before={treasury:active.factions.egypt.treasury,food:active.factions.egypt.food};
  tick(active);tick(control);
  assert.equal(active.factions.egypt.treasury-control.factions.egypt.treasury,3);
  assert.equal(active.factions.egypt.food-control.factions.egypt.food,-3);
  const scarce=upgradeSave(structuredClone(saved));scarce.factions.egypt.food=34;
  assert.equal(nationalBudget(scarce,'egypt').grainCommutation,0,'cash exchange pauses below the store threshold');
  const unsupported=upgradeSave(structuredClone(saved));for(const r of unsupported.regions.filter(r=>r.owner==='egypt'))r.civicSatisfaction=40;
  assert.equal(nationalBudget(unsupported,'egypt').grainCommutation,0,'unsupported districts cannot be charged');
  await page.locator('[data-tab="government"]').click();
  const budgetText=await page.locator('.inspector').innerText();
  assert.match(budgetText,language==='zh'?/征粮折现收入.*征粮折现减少入库粮/s:/Requisition grain commuted to cash.*Requisition grain withheld from stores/s);
  await page.screenshot({path:resolve(output,`${language}-${width}.png`)});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,openingTreasury,researchCost:24,adoptionCost:13,saveMonth:saved.month,paidTreasury:before.treasury,foodBefore:before.food,grainCommutation:actual.grainCommutation,treasuryDifference:3,foodDifference:-3,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
