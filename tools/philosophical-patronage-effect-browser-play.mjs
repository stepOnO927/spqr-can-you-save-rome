// Pay for the entire library-to-policy chain in an ordinary Senate campaign.
// Compare actual research quotes and payments after a manual save reload.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {upgradeSave,nationalBudget} from '../engine.js';
import {researchTerms,researchInnovation} from '../development.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[],payments=[];
page.setDefaultTimeout(30000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
const saved=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
const advance=async()=>{const before=await page.locator('#turn-date').innerText();await page.locator('#advance').click();await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before);if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click()};
const waitFor=async(predicate,max=8)=>{for(let i=0;i<max;i++){const s=await saved();if(predicate(s))return s;await advance()}throw Error('Paid project did not complete in its stated time')};
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#roman-faction').selectOption('senate');
 await page.locator('#difficulty').selectOption('standard');
 await page.locator('#start-guide').evaluate(el=>{el.checked=false;el.dispatchEvent(new Event('change',{bubbles:true}))});
 await page.locator('#start-free').click();
 await page.locator('.grand-site').first().waitFor();
 let state=await saved();assert.equal(state.player,'senate');assert.equal(state.difficulty,'standard');
 for(const [branch,id] of [['material','craft-workshops'],['material','library-organization']]){
  await page.locator('#development').click();
  await page.locator(`[data-dev-branch="${branch}"]`).click();
  const before=await saved(),quote=researchTerms(before,'senate',branch,id);
  const button=page.locator(`[data-research="${id}"]`);assert.equal(await button.isEnabled(),true,`${id} must be researchable`);
  await button.click();const started=await saved();
  assert.equal(started.development.senate.research?.id,id);
  assert.equal(before.factions.senate.treasury-started.factions.senate.treasury,quote.cost);
  payments.push({kind:'research',id,cost:quote.cost,months:quote.months});
  state=await waitFor(s=>s.development.senate.knownMaterial.includes(id),quote.months+2);
 }
 const city=state.regions.find(r=>r.owner==='senate'&&r.terrain==='urban'&&!r.construction&&!r.buildings.includes('library'));
 assert.ok(city,'the Senate needs a city to build its private collection');
 await page.locator(`.grand-site[data-site="${city.id}"]`).evaluate(el=>el.click());
 const build=page.locator('#command-detail [data-build="library"]');assert.equal(await build.isEnabled(),true);
 const beforeBuild=await saved();await build.click();const startedBuild=await saved();
 assert.equal(startedBuild.regions.find(r=>r.id===city.id).construction?.buildingId,'library');
 payments.push({kind:'construction',id:'library',cost:beforeBuild.factions.senate.treasury-startedBuild.factions.senate.treasury,city:city.id});
 state=await waitFor(s=>s.regions.find(r=>r.id===city.id).buildings.includes('library'),6);
 await page.locator('#development').click();await page.locator('[data-dev-branch="idea"]').click();
 const beforeIdea=await saved(),ideaQuote=researchTerms(beforeIdea,'senate','idea','philosophical-patronage');
 const idea=page.locator('[data-research="philosophical-patronage"]');assert.equal(await idea.isEnabled(),true);
 await idea.click();const startedIdea=await saved();
 assert.equal(beforeIdea.factions.senate.treasury-startedIdea.factions.senate.treasury,ideaQuote.cost);
 payments.push({kind:'research',id:'philosophical-patronage',cost:ideaQuote.cost,months:ideaQuote.months});
 state=await waitFor(s=>s.development.senate.knownIdeas.includes('philosophical-patronage'),ideaQuote.months+2);
 await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();
 await page.locator('[data-select-idea="philosophical-patronage"]').click();
 const english=await page.locator('#tech-philosophical-patronage').innerText();
 assert.match(english,/Cost of each national idea research project −3¤ \(minimum 8¤\)/);
 assert.match(english,/Cicero, Letters to Atticus 4\.8/);
 const beforeAdoption=await saved();
 const adopt=page.locator('[data-adopt-idea="philosophical-patronage"]').first();assert.equal(await adopt.isEnabled(),true);
 await adopt.click();const startedAdoption=await saved();
 payments.push({kind:'adoption',id:'philosophical-patronage',cost:beforeAdoption.factions.senate.treasury-startedAdoption.factions.senate.treasury});
 state=await waitFor(s=>Object.values(s.development.senate.slots).flat().includes('philosophical-patronage'),4);
 await page.locator('#load').click();state=await saved();
 assert.ok(state.regions.find(r=>r.id===city.id).buildings.includes('library'));
 assert.ok(state.development.senate.slots.culture.includes('philosophical-patronage'));
 await page.setViewportSize({width:390,height:844});
 await page.locator('#language').click();assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.locator('#mobile-menu').click();
 await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();
 await page.locator('[data-select-idea="philosophical-patronage"]').click();
 const chinese=await page.locator('#tech-philosophical-patronage').innerText();
 assert.match(chinese,/全国每项国家理念研究费用 −3¤（最低 8¤）/);
 assert.match(chinese,/私人藏书室/);
 const active=upgradeSave(structuredClone(state)),control=upgradeSave(structuredClone(state));
 control.development.senate.slots.culture=control.development.senate.slots.culture.map(id=>id==='philosophical-patronage'?null:id);
 const upkeep=nationalBudget(active,'senate').ideaUpkeep-nationalBudget(control,'senate').ideaUpkeep;
 assert.equal(upkeep,2);
 const quotes=[];
 for(const [branch,id,expected] of [['material','road-milestones',0],['idea','central-administration',3]]){
  const a=upgradeSave(structuredClone(active)),b=upgradeSave(structuredClone(control));
  const withIdea=researchTerms(a,'senate',branch,id),withoutIdea=researchTerms(b,'senate',branch,id);
  assert.equal(withoutIdea.cost-withIdea.cost,expected);
  assert.equal(withoutIdea.months,withIdea.months);
  const before=a.factions.senate.treasury-b.factions.senate.treasury;
  assert.equal(researchInnovation(a,'senate',branch,id).ok,true);
  assert.equal(researchInnovation(b,'senate',branch,id).ok,true);
  assert.equal(a.factions.senate.treasury-b.factions.senate.treasury-before,expected);
  quotes.push({branch,id,withoutCost:withoutIdea.cost,withCost:withIdea.cost});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({date:`${state.month}/${Math.abs(state.year)} BCE`,city:city.id,payments,quotes,monthlyUpkeep:upkeep,manualReload:true,languages:['en','zh'],mobileWidth:390,errors,missing}));
}finally{await browser.close()}
