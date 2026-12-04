// Pay for the idea and its separate religious policy through the classic UI,
// then compare two saved campaigns differing only in the equipped idea.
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
  await page.locator('[data-research="provincial-rites-charter"]').click();
  for(let i=0;i<4;i++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-select-idea="provincial-rites-charter"]').click();
  const card=await page.locator('#tech-provincial-rites-charter').innerText();
  for(const phrase of language==='zh'?['地方祭仪协定','承认地方祭仪时','少数信仰≥25%','满意度 / 季 +1','维护费 / 月 +3']:['Provincial Rites Accord','With local rites recognized','minority faith ≥25%','satisfaction / quarter +1','Upkeep / month +3'])assert.ok(card.includes(phrase),`${language}: missing ${phrase}`);
  await page.locator('[data-adopt-idea="provincial-rites-charter"]').first().click();
  for(let i=0;i<2;i++)await page.locator('#step').click();
  await page.locator('[data-tab="ideas"]').click();
  await page.locator('[data-religion-policy="local-rites"]').click();
  for(let i=0;i<3;i++)await page.locator('#step').click();
  await page.locator('#new').click();
  page.once('dialog',dialog=>dialog.accept('1'));
  await page.locator('.setup-saves [data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.player,'senate');
  // Classic-map saves omit the difficulty field; the engine applies Standard
  // rules unless a Veteran/Beginner atlas opening explicitly supplies one.
  assert.equal(saved.difficulty??'standard','standard');
  assert.equal(saved.development.senate.slots.culture[0],'provincial-rites-charter');
  assert.equal(saved.religion.senate.policy,'local-rites');
  assert.equal(saved.religion.senate.transition,null);
  const active=upgradeSave(structuredClone(saved)),control=upgradeSave(structuredClone(saved));
  control.development.senate.slots.culture[0]=null;
  assert.equal(nationalBudget(active,'senate').projectedNet-nationalBudget(control,'senate').projectedNet,-3);
  const before=active.regions.find(r=>r.id==='epirus');
  assert.equal(before.owner,'senate');
  assert.equal(before.faiths[0].id,'hellenic-cults');
  assert.ok(before.faiths.some(f=>f.id!=='hellenic-cults'&&f.share>=25));
  let quarter=null;
  for(let i=0;i<3;i++){
   tick(active);tick(control);
   const epirus=active.regions.find(r=>r.id==='epirus'),plain=control.regions.find(r=>r.id==='epirus');
   assert.equal(epirus.owner,'senate');assert.equal(plain.owner,'senate');
   if(active.month%3===0){
    quarter={month:active.month,epirusSatisfactionDifference:epirus.civicSatisfaction-plain.civicSatisfaction};
    assert.equal(quarter.epirusSatisfactionDifference,1);
    const rome=active.regions.find(r=>r.id==='roma'),romeControl=control.regions.find(r=>r.id==='roma');
    if(rome.owner==='senate'&&romeControl.owner==='senate')assert.equal(rome.civicSatisfaction-romeControl.civicSatisfaction,0,'an aligned Roman province must not receive the accord bonus');
    break;
   }
  }
  assert.ok(quarter,'the saved route must reach a quarterly local settlement');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,saveMonth:saved.month,quarter,upkeepDifference:3,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
