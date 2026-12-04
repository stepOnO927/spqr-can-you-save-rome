// Paid bilingual campaign route for the royal-court alliance policy.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget,royalCourtCredit,diplomacy} from '../engine.js';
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
  await page.locator('[data-research="royal-court-liaison"]').click();
  for(let i=0;i<3;i++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="royal-court-liaison"]').click();
  const card=await page.locator('#tech-royal-court-liaison').innerText();
  for(const expected of language==='zh'?['与独立王国结盟加成 +8','维护费 / 月 +3']:['Alliance credit with independent kingdoms +8','Upkeep / month +3'])assert.ok(card.includes(expected),`${language}: ${expected}`);
  await page.locator('[data-adopt-idea="royal-court-liaison"]').first().click();
  for(let i=0;i<2;i++)await page.locator('#step').click();
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.development.senate.slots.diplomacy[0],'royal-court-liaison');
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.diplomacy[0]=null;
  assert.equal(activeEffects(active,'senate').royalCourtCredit,8);
  assert.equal(royalCourtCredit(active,'senate','galatia'),8);
  assert.equal(royalCourtCredit(control,'senate','galatia'),0);
  assert.equal(royalCourtCredit(active,'senate','caesar'),0);
  assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,-3);
  for(const state of [active,control]){state.wars=[];state.alliances=[];state.relations['galatia:senate']=22}
  const controlAlliance=diplomacy(control,'senate','galatia','alliance'),activeAlliance=diplomacy(active,'senate','galatia','alliance');
  assert.equal(controlAlliance,false);
  assert.equal(activeAlliance,true);
  const before=active.factions.senate.treasury-control.factions.senate.treasury;
  tick(active);tick(control);
  assert.equal(active.factions.senate.treasury-control.factions.senate.treasury-before,-3);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,controlAlliance,activeAlliance,royalCourtCredit:8,monthlyUpkeep:3,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
