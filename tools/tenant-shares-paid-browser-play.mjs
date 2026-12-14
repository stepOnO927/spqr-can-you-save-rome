// Buy Share Tenancy Arrangements in a real campaign, then compare a saved
// policy against the same state without its economy slot.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget} from '../engine.js';
import {ideasPanel} from '../development-ui.js';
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
  for(const [id,months] of [['public-works',3],['estate-organization',3],['negotiated-crop-shares',3]]){
   await expose(id);
   const button=page.locator(`[data-research="${id}"]`);
   assert.equal(await button.isEnabled(),true,`${id} research must be payable`);
   await button.click();
   await advance(months);
  }
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="negotiated-crop-shares"]').click();
  const card=await page.locator('#tech-negotiated-crop-shares').innerText();
  assert.match(card,language==='zh'?/满意度与忠诚 \/ 季 \+1；不满人口迁出上限 225/:/satisfaction and loyalty \/ quarter \+1; distressed outmigration cap 225/);
  assert.match(card,language==='zh'?/国库可用粮食 \/ 月 −1 每处（上限3）/:/State-available food \/ month −1 per territory \(max 3\)/);
  assert.match(card,language==='zh'?/维护费 \/ 月 \+1/:/Upkeep \/ month \+1/);
  const forecast=await page.locator('#tech-negotiated-crop-shares .dev-budget-preview').first().innerText();
  const foodForecast=forecast.match(/(?:Projected food \/ month|预计粮食 \/ 月): ([+-]?\d+) → ([+-]?\d+)/);
  assert.ok(foodForecast,'the adoption preview shows both food flows');
  assert.equal(Number(foodForecast[2])-Number(foodForecast[1]),-3,'the preview includes the real public-grain share');
  await page.locator('[data-adopt-idea="negotiated-crop-shares"]').first().click();
  await advance(2);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.slots.economy[0],'negotiated-crop-shares');
  for(const id of ['public-works','estate-organization','negotiated-crop-shares'])assert.ok(saved.development.senate.knownIdeas.includes(id),id);
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.economy[0]=null;
  const fullStore=upgradeSave(structuredClone(saved));
  fullStore.development.senate.slots.economy[0]=null;
  fullStore.factions.senate.food=nationalBudget(fullStore,'senate').foodCapacity;
  assert.match(ideasPanel(fullStore,language),language==='zh'?/粮仓已满，调整后收入仍超过消耗/:/Both flows still exceed demand at full stores/);
  const rural=active.regions.filter(r=>r.owner==='senate'&&productiveEstateRegion(r));
  assert.ok(rural.length>=3,'Senate needs three producing rural territories');
  const paid=nationalBudget(active,'senate'),base=nationalBudget(control,'senate');
  assert.equal(paid.tenantFood,3);
  assert.equal(paid.foodProduction,base.foodProduction,'state share does not change gross harvest');
  assert.equal(paid.foodNet-base.foodNet,-3);
  assert.equal(paid.projectedNet-base.projectedNet,-1);
  const pair=rural.flatMap(from=>grandAdjacent(from.id).map(edge=>[from,active.regions.find(r=>r.id===edge.to)])).find(([from,to])=>to?.owner==='senate'&&to.id!==from.id);
  assert.ok(pair,'a productive Senate estate needs an owned neighbor');
  const [from,to]=pair;
  for(const state of [active,control]){
   const origin=state.regions.find(r=>r.id===from.id),destination=state.regions.find(r=>r.id===to.id);
   origin.population=200000;origin.civicSatisfaction=20;destination.civicSatisfaction=90;
   for(const edge of grandAdjacent(from.id)){
    const other=state.regions.find(r=>r.id===edge.to);
    if(other?.owner==='senate'&&other.id!==to.id)other.civicSatisfaction=20;
   }
  }
  const beforeFrom=active.regions.find(r=>r.id===from.id).population;
  advanceDemography(active);advanceDemography(control);
  const activeMoved=beforeFrom-active.regions.find(r=>r.id===from.id).population;
  const controlMoved=beforeFrom-control.regions.find(r=>r.id===from.id).population;
  assert.equal(activeMoved,225,'a 200,000-person estate reaches the 225-person cap');
  assert.equal(controlMoved,150);
  assert.equal(active.regions.find(r=>r.id===to.id).population-control.regions.find(r=>r.id===to.id).population,75);
  const restored=upgradeSave(structuredClone(saved)),ordinary=upgradeSave(structuredClone(saved));
  ordinary.development.senate.slots.economy[0]=null;
  restored.factions.senate.food=ordinary.factions.senate.food=30;
  const monthly=[];
  for(let n=0;n<2;n++){
   tick(restored);tick(ordinary);
   monthly.push({month:restored.month,food:restored.factions.senate.food-ordinary.factions.senate.food,treasury:restored.factions.senate.treasury-ordinary.factions.senate.treasury});
   assert.equal(monthly.at(-1).food,-3*(n+1));
   assert.equal(monthly.at(-1).treasury,-1*(n+1));
  }
  const civic=upgradeSave(structuredClone(saved)),civicControl=upgradeSave(structuredClone(saved));
  civicControl.development.senate.slots.economy[0]=null;
  for(const state of [civic,civicControl]){
   state.month=2;state.factions.senate.food=80;
   const estate=state.regions.find(r=>r.id===from.id);
   estate.civicSatisfaction=60;estate.loyalty=60;
  }
  tick(civic);tick(civicControl);
  const civicEstate=civic.regions.find(r=>r.id===from.id),ordinaryEstate=civicControl.regions.find(r=>r.id===from.id);
  assert.equal(civicEstate.civicSatisfaction-ordinaryEstate.civicSatisfaction,1);
  assert.equal(civicEstate.loyalty-ordinaryEstate.loyalty,1);
  const longer=[];
  if(language==='en'&&!process.env.SPQR_FAST){
   for(const seed of [49049,101,503,2027]){
    const policy=upgradeSave(structuredClone(saved)),without=upgradeSave(structuredClone(saved));
    policy.seed=without.seed=seed;
    without.development.senate.slots.economy[0]=null;
    for(let turn=1;turn<=120;turn++){
     tick(policy);tick(without);
     if(turn%12===0){
      const summary=state=>{const owned=state.regions.filter(r=>r.owner==='senate'),budget=nationalBudget(state,'senate');return {year:state.year,month:state.month,food:state.factions.senate.food,foodCapacity:budget.foodCapacity,treasury:state.factions.senate.treasury,regions:owned.length,meanLoyalty:Math.round(owned.reduce((sum,r)=>sum+r.loyalty,0)/Math.max(1,owned.length)),tax:budget.tax}};
      longer.push({seed,turn,policy:summary(policy),without:summary(without)});
     }
    }
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,month:saved.month,forecast,rural:rural.length,from:from.id,to:to.id,activeMoved,controlMoved,quarterlySatisfaction:civicEstate.civicSatisfaction-ordinaryEstate.civicSatisfaction,quarterlyLoyalty:civicEstate.loyalty-ordinaryEstate.loyalty,monthly,longer,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
