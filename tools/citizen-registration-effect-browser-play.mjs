// Research and adopt the registration idea through both language interfaces, then
// compare saved campaigns with and without that one equipped idea.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget} from '../engine.js';
import {activeEffects,citizenRegistrationSite} from '../development.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const [language,width] of [['en',1440],['zh',390]].filter(([value])=>!process.env.SPQR_TEST_LANG||value===process.env.SPQR_TEST_LANG)){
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
  if(width<=700)await page.locator('#tech-citizen-registration .dev-node-toggle').click();
  await page.locator('[data-research="citizen-registration"]').click();
  for(let i=0;i<3;i++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="citizen-registration"]').click();
  const card=await page.locator('#tech-citizen-registration').innerText();
  for(const expected of language==='zh'?['己方意大利地区且行政融合度≥45：当地忠诚 / 季 +1','至少有一处合格领土时：全国兵源 / 月 +80','维护费 / 月 +2']:['Owned Italian territory with integration ≥45: local loyalty / quarter +1','With at least one eligible territory: national manpower / month +80','Upkeep / month +2'])assert.ok(card.includes(expected),`${language}: ${expected}`);
  assert.match(card,language==='zh'?/按当前领土有 \d+ 处合格的意大利地区/:/At current holdings, \d+ eligible Italian territories/);
  await page.locator('[data-adopt-idea="citizen-registration"]').first().click();
  for(let i=0;i<2;i++)await page.locator('#step').click();
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.slots.government[0],'citizen-registration');
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.government[0]=null;
  assert.equal(activeEffects(active,'senate').citizenRegistrationManpower,80);
  assert.equal(activeEffects(active,'senate').citizenRegistration,1);
  assert.equal(nationalBudget(active,'senate').manpowerNet-nationalBudget(control,'senate').manpowerNet,80);
  assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,-2);
  const starting=new Map(active.regions.filter(r=>r.owner==='senate'&&r.loyalty<95).map(r=>[r.id,citizenRegistrationSite(r,'senate')]));
  const months=[];let quarters=0;
  for(let i=0;i<4;i++){
   const before=active.factions.senate.manpower-control.factions.senate.manpower;
   tick(active);tick(control);
   if(active.month%3===0)quarters++;
   assert.equal(active.factions.senate.manpower-control.factions.senate.manpower-before,80);
   const matching=active.regions.filter(r=>starting.has(r.id)&&r.owner==='senate'&&control.regions.find(other=>other.id===r.id)?.owner==='senate');
   assert.ok(matching.length>0);
   for(const site of matching)assert.equal(site.loyalty-control.regions.find(other=>other.id===site.id).loyalty,starting.get(site.id)?quarters:0,site.id);
   months.push({month:active.month,manpowerDifference:active.factions.senate.manpower-control.factions.senate.manpower,eligibleLoyaltyDifference:quarters,outsideLoyaltyDifference:0,treasuryDifference:active.factions.senate.treasury-control.factions.senate.treasury});
  }
  for(const state of [active,control])for(const site of state.regions)if(['roma','italiaN','italiaS'].includes(site.macro||site.id))site.owner='caesar';
  assert.equal(nationalBudget(active,'senate').manpowerNet-nationalBudget(control,'senate').manpowerNet,0);
  assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,-2);
  assert.equal(nationalBudget(upgradeSave(structuredClone(active)),'senate').manpowerNet-nationalBudget(control,'senate').manpowerNet,0);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,months,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
