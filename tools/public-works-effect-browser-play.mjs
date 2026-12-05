// Pay for the idea through both language interfaces, then audit the next quarter.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,tick,nationalBudget,constructionCheck} from '../engine.js';
import {PUBLIC_WORKS_BUILDINGS} from '../development.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs/public-works-effect');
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
  await page.locator('#faction-choice').selectOption('senate');
  await page.locator('#start-campaign').click();
  const treasury=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')).factions.senate.treasury);
  const openingTreasury=await treasury();
  await page.locator('[data-tab="development"]').click();
  await page.locator('[data-dev-branch="idea"]').click();
  await page.locator('[data-research="public-works"]').click();
  assert.equal(openingTreasury-await treasury(),24,'the actual research order must charge 24 treasury');
  for(let i=0;i<3;i++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="public-works"]').click();
  const card=await page.locator('#tech-public-works').innerText();
  for(const phrase of language==='zh'?['国家公共工程','全国每项建筑费用','忠诚 / 季']:['State-Sponsored Public Works','Cost of each building project nationwide','loyalty / quarter'])assert.ok(card.includes(phrase),`${language}: missing ${phrase}`);
  await page.locator('#tech-public-works details.dev-effect summary').click();
  const eligible=await page.locator('#tech-public-works details.dev-effect').innerText();
  for(const phrase of language==='zh'?['道路','港口','渡槽']:['Road','Port','Aqueduct'])assert.ok(eligible.includes(phrase),`${language}: eligible building missing ${phrase}`);
  await page.screenshot({path:resolve(output,`card-${language}-${width}.png`)});
  const beforeAdoption=await treasury();
  await page.locator('[data-adopt-idea="public-works"]').first().click();
  assert.equal(beforeAdoption-await treasury(),12,'the actual adoption order must charge 12 treasury');
  for(let i=0;i<4;i++)await page.locator('#step').click();
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.player,'senate');
  assert.equal(saved.month,8,'the paid campaign should be saved just before a quarterly settlement');
  assert.equal(saved.development.senate.slots.economy[0],'public-works');
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="load"]').click();
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
  assert.equal(restored.development.senate.slots.economy[0],'public-works');
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.economy[0]=null;
  const own=active.regions.filter(site=>site.owner==='senate');
  const withWorks=own.find(site=>site.buildings.some(building=>PUBLIC_WORKS_BUILDINGS.has(building))&&site.loyalty<100);
  const withoutWorks=own.find(site=>!site.buildings.some(building=>PUBLIC_WORKS_BUILDINGS.has(building))&&site.loyalty<100);
  assert.ok(withWorks&&withoutWorks,'the actual campaign needs both a supported and unsupported district below the loyalty cap');
  const buildSite=own.find(site=>!site.buildings.includes('road')&&constructionCheck(active,'senate',site.id,'road').ok&&constructionCheck(control,'senate',site.id,'road').ok);
  assert.ok(buildSite,'the paid campaign needs a legal road quote');
  const activeQuote=constructionCheck(active,'senate',buildSite.id,'road'),controlQuote=constructionCheck(control,'senate',buildSite.id,'road');
  assert.equal(controlQuote.cost-activeQuote.cost,4,'the national idea should reduce an actual construction quote by four coins');
  assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,-1,'the policy should cost one treasury per month');
  tick(active);tick(control);
  assert.equal(active.month,9);
  const loyaltyDifference=id=>active.regions.find(site=>site.id===id).loyalty-control.regions.find(site=>site.id===id).loyalty;
  assert.equal(loyaltyDifference(withWorks.id),1,'completed public works should support local loyalty at the quarter');
  assert.equal(loyaltyDifference(withoutWorks.id),0,'the policy should not grant loyalty without completed public works');
  assert.equal(active.factions.senate.treasury-control.factions.senate.treasury,-1);
  await page.screenshot({path:resolve(output,`${language}-${width}.png`)});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,openingTreasury,researchCost:24,adoptionCost:12,saveMonth:saved.month,withWorks:withWorks.id,withoutWorks:withoutWorks.id,buildSite:buildSite.id,roadCost:[controlQuote.cost,activeQuote.cost],loyaltyGain:loyaltyDifference(withWorks.id),treasuryDifference:-1,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
