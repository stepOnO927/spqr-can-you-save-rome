// Follow the actual campaign controls, then compare the equipped policy with
// an otherwise identical saved campaign across an ordinary quarterly review.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget} from '../engine.js';
import {activeEffects} from '../development.js';
import {HOME_CULTURE} from '../local-society.js';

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
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  try{
   await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
   await page.evaluate(value=>localStorage.setItem('spqr-lang',value),language);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#entry-continue').click();
   await page.locator('#new').click();
   await page.locator('#faction-choice').selectOption('senate');
   await page.locator('#start-campaign').click();
   await page.locator('[data-tab="development"]').click();
   await page.locator('[data-dev-branch="idea"]').click();
   if(width<700){
    const toggle=page.locator('#tech-cultural-accommodation .dev-node-toggle');
    for(let n=0;n<12&&!await toggle.isVisible();n++)await page.locator('[data-tree-pan="right"]').click();
    assert.equal(await toggle.isVisible(),true,'culture card must be reachable by the phone tree controls');
    if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
   }
   await page.locator('[data-research="cultural-accommodation"]').click();
   for(let i=0;i<3;i++)await page.locator('#step').click();
   await page.locator('[data-tab="ideas"]').click();
   await page.locator('[data-select-idea="cultural-accommodation"]').click();
   const card=await page.locator('#tech-cultural-accommodation').innerText();
   for(const expected of language==='zh'?['异文化领土且融合度≥45：当地满意度 / 季 +1','国家稳定度低于80时：稳定度 / 季 +1','国库 / 月 −1']:['Different-culture territory with integration ≥45: local satisfaction / quarter +1','stability below 80: stability / quarter +1','Treasury / month −1'])assert.ok(card.includes(expected),`${language}: ${expected}`);
   await page.locator('[data-adopt-idea="cultural-accommodation"]').first().click();
   for(let i=0;i<2;i++)await page.locator('#step').click();
   await page.locator('#new').click();
   page.once('dialog',dialog=>dialog.accept('1'));
   await page.locator('.setup-saves [data-slot="save"]').click();
   const saved=upgradeSave(await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1'))));
   assert.equal(saved.development.senate.slots.culture[0],'cultural-accommodation');
   assert.equal(activeEffects(saved,'senate').culturalAccommodation,1);
   const eligible=saved.regions.find(r=>r.owner==='senate'&&r.culture!==HOME_CULTURE.senate&&(r.integration??60)>=45);
   assert.ok(eligible,'a naturally owned integrated foreign province must exist');
   const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
   control.development.senate.slots.culture[0]=null;
   for(const state of [active,control]){
    state.wars=[];state.month=2;state.factions.senate.stability=60;
    for(const region of state.regions.filter(r=>r.owner==='senate')){
     region.civicSatisfaction=55;
     if(region.culture!==HOME_CULTURE.senate&&region.id!==eligible.id)region.integration=30;
    }
   }
   const beforeTreasury=active.factions.senate.treasury-control.factions.senate.treasury;
   assert.equal(nationalBudget(active,'senate').stability-nationalBudget(control,'senate').stability,0,'quarterly effect is not forecast for February');
   assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,-1);
   tick(active);tick(control);
   assert.equal(active.month,3);
   assert.equal(active.factions.senate.stability-control.factions.senate.stability,1);
   assert.equal(active.regions.find(r=>r.id===eligible.id).civicSatisfaction-control.regions.find(r=>r.id===eligible.id).civicSatisfaction,1);
   assert.equal(active.factions.senate.treasury-control.factions.senate.treasury-beforeTreasury,-1);
   const home=active.regions.find(r=>r.owner==='senate'&&r.culture===HOME_CULTURE.senate);
   assert.equal(home.civicSatisfaction-control.regions.find(r=>r.id===home.id).civicSatisfaction,0);
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   console.log(JSON.stringify({language,width,savedMonth:saved.month,eligible:eligible.id,stabilityDelta:1,satisfactionDelta:1,treasuryDelta:-1,errors,missing}));
  }finally{await page.close()}
 }
}finally{await browser.close()}
