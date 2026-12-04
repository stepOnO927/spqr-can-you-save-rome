// Pay for the prerequisite and policy in both languages, then compare saved
// campaign turns against the same state without the equipped policy.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget} from '../engine.js';
import {activeEffects} from '../development.js';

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
  await page.locator('[data-research="provincial-autonomy"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="provincial-autonomy"]').click();
  const card=await page.locator('#tech-provincial-autonomy').innerText();
  assert.match(card,language==='zh'?/各辖区忠诚 \/ 季 \+2[\s\S]*国库 \/ 月 −2|国库 \/ 月 −2[\s\S]*各辖区忠诚 \/ 季 \+2/:/Loyalty in each owned territory \/ quarter \+2[\s\S]*Treasury \/ month −2|Treasury \/ month −2[\s\S]*Loyalty in each owned territory \/ quarter \+2/);
  assert.match(card,language==='zh'?/每月 2¤ 是政策直接支出。[\s\S]*国库净变化可能不同/:/2¤ monthly cost is a direct policy expense.[\s\S]*net treasury change can vary/);
  await page.locator('[data-adopt-idea="provincial-autonomy"]').first().click();
  for(let month=0;month<2;month++)await page.locator('#step').click();
  assert.match(await page.locator('.dev-category').nth(1).locator('.dev-slot').first().innerText(),language==='zh'?/行省自治/:/Provincial Autonomy/);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.player,'senate');
  assert.ok(saved.development.senate.knownIdeas.includes('senatorial-consultation'));
  assert.equal(saved.development.senate.slots.government[0],'provincial-autonomy');
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.government[0]=null;
  assert.equal(activeEffects(active,'senate').treasury,-2);
  assert.equal(activeEffects(active,'senate').loyalty,2);
  assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,-2);
  assert.equal(nationalBudget(active,'senate').stability-nationalBudget(control,'senate').stability,0);
  const startingLoyalty=new Map(active.regions.filter(r=>r.owner==='senate').map(r=>[r.id,r.loyalty]));
  const months=[];let expectedLoyalty=0;
  for(let step=0;step<3;step++){
   tick(active);tick(control);
   if(active.month%3===0)expectedLoyalty+=2;
   const matching=active.regions.filter(r=>r.owner==='senate'&&control.regions.find(other=>other.id===r.id)?.owner==='senate'&&startingLoyalty.has(r.id)&&startingLoyalty.get(r.id)<=94);
   assert.ok(matching.length>0);
   assert.deepEqual([...new Set(matching.map(r=>r.loyalty-control.regions.find(other=>other.id===r.id).loyalty))],[expectedLoyalty]);
   const treasuryDifference=active.factions.senate.treasury-control.factions.senate.treasury;
   if(step===0)assert.equal(treasuryDifference,-2);
   months.push({month:active.month,loyaltyDifference:expectedLoyalty,treasuryDifference,netDifference:nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,months,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
