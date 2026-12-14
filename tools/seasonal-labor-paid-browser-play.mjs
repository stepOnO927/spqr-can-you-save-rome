// Buy the entire seasonal labor chain in the campaign UI, then compare a saved
// policy against the same campaign without its economy slot.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget} from '../engine.js';
import {advanceDemography,productiveEstateRegion} from '../local-society.js';
import {grandAdjacent} from '../grand-operations.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const [language,width] of [['en',1440],['zh',390]]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.setDefaultTimeout(30000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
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
  const expose=async id=>{
   if(width>700)return;
   const toggle=page.locator(`#tech-${id} .dev-node-toggle`);
   for(let n=0;n<8&&!await toggle.isVisible();n++)await page.locator('[data-tree-pan="right"]').click();
   assert.equal(await toggle.isVisible(),true,`${id} must be reachable on phone`);
   if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
  };
  const advance=async count=>{for(let n=0;n<count;n++)await page.locator('#step').click()};
  for(const [id,months] of [['public-works',3],['estate-organization',3],['seasonal-labor-contracts',3]]){
   await expose(id);
   const button=page.locator(`[data-research="${id}"]`);
   assert.equal(await button.isEnabled(),true,`${id} research must be payable`);
   await button.click();
   await advance(months);
  }
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="seasonal-labor-contracts"]').click();
  const card=await page.locator('#tech-seasonal-labor-contracts').innerText();
  assert.match(card,language==='zh'?/有产出乡村领土粮食 \/ 月 \+1 每处（上限3）；不满人口迁出上限 300/:/Food \/ month \+1 per productive rural territory \(max 3\); distressed outmigration cap 300/);
  assert.match(card,language==='zh'?/维护费 \/ 月 \+3/:/Upkeep \/ month \+3/);
  const forecast=await page.locator('#tech-seasonal-labor-contracts .dev-budget-preview').first().innerText();
  assert.match(forecast,language==='zh'?/储粮[\s\S]*盈余会损失/:/Stores[\s\S]*later surplus is lost/);
  await page.locator('[data-adopt-idea="seasonal-labor-contracts"]').first().click();
  await advance(2);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.slots.economy[0],'seasonal-labor-contracts');
  for(const id of ['public-works','estate-organization','seasonal-labor-contracts'])assert.ok(saved.development.senate.knownIdeas.includes(id),id);
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.economy[0]=null;
  const productive=active.regions.filter(r=>r.owner==='senate'&&productiveEstateRegion(r)).length;
  assert.ok(productive>0,'Senate must own at least one productive rural territory');
  const foodGain=Math.min(3,productive),paid=nationalBudget(active,'senate'),base=nationalBudget(control,'senate');
  assert.equal(paid.seasonalFood,foodGain);
  assert.equal(paid.foodNet-base.foodNet,foodGain);
  assert.equal(paid.projectedNet-base.projectedNet,-3);
  const pair=active.regions.flatMap(from=>from.owner==='senate'&&productiveEstateRegion(from)?grandAdjacent(from.id).map(edge=>[from,active.regions.find(r=>r.id===edge.to)]):[]).find(([from,to])=>to?.owner==='senate'&&to.id!==from.id);
  assert.ok(pair,'a productive Senate estate needs an owned neighbor');
  const [from,to]=pair;
  for(const state of [active,control]){
   const origin=state.regions.find(r=>r.id===from.id),destination=state.regions.find(r=>r.id===to.id);
   origin.population=100000;origin.civicSatisfaction=20;destination.civicSatisfaction=90;
   for(const edge of grandAdjacent(from.id)){
    const other=state.regions.find(r=>r.id===edge.to);
    if(other?.owner==='senate'&&other.id!==to.id)other.civicSatisfaction=20;
   }
  }
  const beforeFrom=active.regions.find(r=>r.id===from.id).population;
  advanceDemography(active);advanceDemography(control);
  const activeMoved=beforeFrom-active.regions.find(r=>r.id===from.id).population;
  const controlMoved=beforeFrom-control.regions.find(r=>r.id===from.id).population;
  assert.equal(activeMoved,300);assert.equal(controlMoved,150);
  assert.equal(active.regions.find(r=>r.id===to.id).population-control.regions.find(r=>r.id===to.id).population,150);
  const restored=upgradeSave(structuredClone(saved)),ordinary=upgradeSave(structuredClone(saved));
  ordinary.development.senate.slots.economy[0]=null;
  assert.equal(restored.development.senate.slots.economy[0],'seasonal-labor-contracts');
  assert.equal(nationalBudget(restored,'senate').seasonalFood,foodGain);
  const savedFood=saved.factions.senate.food;
  // The natural month-12 Senate stockpile is at capacity. Give both copies
  // equal storage headroom so the forecasted harvest can be observed.
  restored.factions.senate.food=ordinary.factions.senate.food=30;
  const monthly=[];
  for(let n=0;n<2;n++){
   tick(restored);tick(ordinary);
   monthly.push({month:restored.month,food:restored.factions.senate.food-ordinary.factions.senate.food,treasury:restored.factions.senate.treasury-ordinary.factions.senate.treasury});
   assert.equal(monthly.at(-1).food,foodGain*(n+1));
   assert.equal(monthly.at(-1).treasury,-3*(n+1));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,month:saved.month,savedFood,productive,foodGain,upkeep:3,from:from.id,to:to.id,activeMoved,controlMoved,monthly,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
