// Pay for the field-reconnaissance idea in each language, then compare its
// actual scout and probe reports against an unequipped tactical opening.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame,upgradeSave,nationalBudget} from '../engine.js';
import {sendScouts,probePositions,advanceRecon,latestRecon} from '../reconnaissance.js';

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
  await page.locator('[data-research="field-reconnaissance"]').click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="field-reconnaissance"]').click();
  const card=await page.locator('#tech-field-reconnaissance').innerText();
  assert.match(card,language==='zh'?/斥候与试探侦察：发现概率 \+12 个百分点/:/Scouts and probes: detection chance \+12 percentage points/);
  assert.match(card,language==='zh'?/兵力估算误差与误报概率也会降低/:/Strength estimates and misinformation risk also improve/);
  await page.locator('[data-adopt-idea="field-reconnaissance"]').first().click();
  for(let month=0;month<3;month++)await page.locator('#step').click();
  assert.match(await page.locator('.dev-category').first().locator('.dev-slot').first().innerText(),language==='zh'?/战场斥候编组/:/Field Scout Coordination/);
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=upgradeSave(await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1'))));
  assert.equal(saved.development.senate.slots.military[0],'field-reconnaissance');
  const control=upgradeSave(structuredClone(saved));control.development.senate.slots.military[0]=null;
  assert.equal(nationalBudget(control,'senate').projectedNet-nationalBudget(saved,'senate').projectedNet,2,'the adopted policy must charge its monthly upkeep');
  const counts={scouts:{plain:0,trained:0,misses:0,narrower:0},probe:{plain:0,trained:0,misses:0,narrower:0}};
  for(const kind of ['scouts','probe'])for(let seed=1;seed<=96;seed++){
   const reports={};
   for(const training of ['plain','trained']){
    const state=newGrandGame('senate');
    state.development.senate.slots.military=[...(training==='trained'?saved:control).development.senate.slots.military];
    state.reconSeed=Math.imul(seed,0x9e3779b9)>>>0;
    const result=kind==='scouts'?sendScouts(state,'italy','cisalpine'):probePositions(state,'italy','cisalpine');
    assert.equal(result.ok,true);
    if(kind==='scouts')advanceRecon(state);
    reports[training]=latestRecon(state,'senate','cisalpine');
    if(reports[training].min!=null)counts[kind][training]++;
    else if(training==='trained')counts[kind].misses++;
   }
   if(reports.plain.min!=null&&reports.trained.min!=null&&reports.trained.max-reports.trained.min<reports.plain.max-reports.plain.min)counts[kind].narrower++;
  }
  for(const kind of ['scouts','probe']){
   assert.ok(counts[kind].trained>counts[kind].plain,`${kind} detection should improve`);
   assert.ok(counts[kind].narrower>0,`${kind} range should sometimes narrow`);
   assert.ok(counts[kind].misses>0,`${kind} should remain uncertain`);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,paid:true,upkeep:2,counts,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
