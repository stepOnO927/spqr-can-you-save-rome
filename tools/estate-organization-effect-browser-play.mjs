// Pay for an economy idea and its prerequisite in the campaign UI, then
// compare monthly food and administration upkeep against an unequipped copy.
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
  page.setDefaultNavigationTimeout(60000);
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
  const showResearch=async id=>{
   if(width>700)return;
   const toggle=page.locator(`#tech-${id} .dev-node-toggle`);
   for(let step=0;step<5&&!await toggle.isVisible();step++)await page.locator('[data-tree-pan="right"]').click();
   assert.equal(await toggle.isVisible(),true,`phone research node ${id} must be reachable`);
   if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
  };
  await showResearch('public-works');
  await page.locator('[data-research="public-works"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await showResearch('estate-organization');
  await page.locator('[data-research="estate-organization"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="estate-organization"]').click();
  const card=await page.locator('#tech-estate-organization').innerText();
  assert.match(card,language==='zh'?/粮食 \/ 月 \+2[\s\S]*维护费 \/ 月 \+1/:/Food \/ month \+2[\s\S]*Upkeep \/ month \+1/);
  await page.locator('[data-adopt-idea="estate-organization"]').first().click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  assert.match(await page.locator('.dev-category').nth(3).locator('.dev-slot').first().innerText(),language==='zh'?/庄园组织/:/Estate Organization/);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.player,'senate');
  assert.ok(saved.development.senate.knownIdeas.includes('public-works'));
  assert.equal(saved.development.senate.slots.economy[0],'estate-organization');
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.economy[0]=null;
  const withBudget=nationalBudget(active,'senate'),withoutBudget=nationalBudget(control,'senate');
  assert.equal(withBudget.foodNet-withoutBudget.foodNet,2);
  assert.equal(withBudget.projectedNet-withoutBudget.projectedNet,-1);
  const byId=s=>new Map(s.regions.filter(r=>r.owner==='senate').map(r=>[r.id,r.loyalty]));
  const initialLoyalty=byId(active);
  const monthResults=[];
  for(let step=0;step<3;step++){
   tick(active);tick(control);
   const sameOwnership=active.regions.filter(r=>r.owner==='senate').map(r=>r.id).filter(id=>control.regions.find(r=>r.id===id)?.owner==='senate');
   const loyaltyDifferences=sameOwnership.filter(id=>initialLoyalty.has(id)).map(id=>active.regions.find(r=>r.id===id).loyalty-control.regions.find(r=>r.id===id).loyalty);
   const foodDifference=active.factions.senate.food-control.factions.senate.food;
   assert.equal(foodDifference,2*(step+1));
   assert.equal(active.factions.senate.treasury-control.factions.senate.treasury,-(step+1));
   assert.ok(loyaltyDifferences.length>0);
   assert.deepEqual([...new Set(loyaltyDifferences)],[0]);
   monthResults.push({month:active.month,foodDifference,loyaltyDifferences:[...new Set(loyaltyDifferences)]});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,foodForecastDifference:2,treasuryForecastDifference:-1,monthResults,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
