import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=(process.env.SPQR_TEST_URL||'http://127.0.0.1:5173').replace(/\/$/,'');
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');
  const unit=s.armies.find(a=>a.id==='xiii');
  unit.seaSupplyCargo={stockFood:3,shipments:[]};unit.provisions=2;
  s.wars=[];s.factions.caesar.food=-100;s.markets.regions.cisalpine.goods.provisions.stock=2;s.markets.regions.cisalpine.goods.provisions.production=0;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();await page.locator('[data-army="xiii"]').first().click();
 assert.equal(await page.locator('#load-roman-rations').count(),1,JSON.stringify(await page.evaluate(()=>({url:location.href,setup:!!document.querySelector('.setup-panel'),activeTab:document.querySelector('[data-tab].active')?.getAttribute('data-tab'),panel:document.querySelector('.inspector')?.innerText.slice(0,500),selectedArmy:document.querySelector('.inspector .selected-army')?.innerText,markerCount:document.querySelectorAll('[data-army="xiii"]').length}))));
 assert.match(await page.locator('#load-roman-rations').innerText(),/装载一批行军口粮/);
 const pack=page.locator('[data-pack-convoy="sea"]');
 assert.match(await pack.textContent(),/装入行军背包 3/);
 await pack.click();
 assert.equal(await pack.count(),0);
 await page.locator('#load-roman-rations').click();await page.locator('#load-roman-rations').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const loaded=saved.armies.find(a=>a.id==='xiii');
 assert.deepEqual([loaded.provisions,loaded.seaSupplyCargo.stockFood],[5,0]);
 console.log('Campaign packed the three delivered sea provisions in Chinese.');
 assert.equal(saved.markets.regions.cisalpine.goods.provisions.stock,0);assert.equal(saved.armies.find(a=>a.id==='xiii').fieldRations,12000);
 await page.locator('#step').click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.armies.find(a=>a.id==='xiii').fieldRations,4800);
 assert.equal(saved.armies.find(a=>a.id==='xiii').provisionsUsed,7200);

 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');
  s.markets.regions.cisalpine.goods.provisions.stock=1;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('[data-army="xiii"]').first().click();
 assert.match(await page.locator('#load-roman-rations').innerText(),/装载一批行军口粮/);
 await page.locator('#load-roman-rations').click();await page.locator('#save').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.markets.regions.cisalpine.goods.provisions.stock,0);
 assert.equal(saved.armies.find(a=>a.id==='xiii').fieldRations,6000);
 await page.locator('#language').click();await page.locator('[data-army="xiii"]').first().click();
 assert.match(await page.locator('#command-detail').innerText(),/FIELD RATIONS/);
 await page.locator('#load').click();await page.locator('[data-army="xiii"]').first().click();
 assert.match(await page.locator('#command-detail').innerText(),/6,000 soldier-months/);

 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');
  s.markets.regions.cisalpine.goods.weapons.stock=0;s.markets.regions.cisalpine.goods.weapons.production=0;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.locator('[data-army="xiii"]').first().click();
 assert.equal(await page.locator('#recruit').isDisabled(),true);
 assert.match(await page.locator('#recruit').innerText(),/本地兵器1批（库存0）/);
 assert.match(await page.locator('.recruit-reason').innerText(),/本地至少需要1批兵器/);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');
  s.markets.regions.cisalpine.goods.weapons.stock=1;s.markets.regions.cisalpine.goods.weapons.production=0;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();await page.locator('[data-army="xiii"]').first().click();
 assert.match(await page.locator('#recruit').innerText(),/本地兵器1批（库存1）/);
 await page.locator('#recruit').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.markets.regions.cisalpine.goods.weapons.stock,0);
 assert.equal(saved.armies.find(a=>a.id==='levy1').equipmentMaterials.weapons,1);

 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');
  s.markets.regions.cisalpine.goods.weapons.stock=0;s.markets.regions.cisalpine.goods.weapons.production=0;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('[data-city="MEDIOLANUM"]').first().dispatchEvent('click');await page.locator('#city-region').click();
 assert.equal(await page.locator('#recruit-region').isDisabled(),true);
 assert.match(await page.locator('#recruit-feedback').innerText(),/本地缺少兵器/);
 await page.locator('#language').click();
 await page.locator('[data-city="MEDIOLANUM"]').first().dispatchEvent('click');await page.locator('#city-region').click();
 assert.match(await page.locator('#recruit-feedback').innerText(),/Requires 1 local weapons batch/);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');
  s.markets.regions.cisalpine.goods.weapons.stock=1;s.markets.regions.cisalpine.goods.weapons.production=0;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.reload();await page.locator('[data-city="MEDIOLANUM"]').first().dispatchEvent('click');await page.locator('#city-region').click();
 await page.locator('#recruit-region').click();await page.locator('#save').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.markets.regions.cisalpine.goods.weapons.stock,0);
 assert.equal(saved.armies.find(a=>a.id==='levy1').equipmentMaterials.weapons,1);
 // A foreign column carries 3 pack provisions and a purchased batch.
 // Exercise the saved move in both views, with no change of treasury or
 // soldiers supplied by the test once it starts.
 await page.evaluate(async()=>{
  const {newGame,buyCampRations,moveArmy}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {observeControl}=await import('/control-intelligence.js?v=world-main-merge-1');
  const {proposeAgreement}=await import('/agreements.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('senate',{eurasia:true,seed:230}),'expert',false,{localSeed:230});
  const column=state.armies.find(a=>a.id==='italy');
  Object.assign(column,{region:'hanHexi',men:1900,provisions:3});
  state.relations['han:senate']=80;
  observeControl(state);
  const access={permittedParty:'senate',permittedTerritories:['hanHexi','hanGuanzhong']};
  if(!proposeAgreement(state,'senate','han','military_access',{access}).ok)throw Error('Access refused');
  state.markets.regions.hanHexi.goods.provisions.stock=12;
  if(!buyCampRations(state,'senate',column.id).ok||!moveArmy(state,column.id,'hanGuanzhong').ok)throw Error('March refused');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const showColumn=()=>page.locator('[data-army="italy"]').first().dispatchEvent('click');
 const outlook=page.locator('.march-ration-report').first();
 await showColumn();
 assert.match(await outlook.textContent(),/常规行军.*本段还需 7 个月.*还缺 6 份/);
 const supply=page.locator('[data-march-supply]').first();
 await supply.click();
 assert.match(await outlook.textContent(),/自给行军.*恢复常规补给/);
 await supply.click();
 assert.match(await outlook.textContent(),/常规行军.*放弃自动装粮/);
 await supply.click();
 await page.locator('#step').click();
 await showColumn();
 assert.match(await outlook.textContent(),/本月行军粮已发足.*补给线仍中断.*背包剩 1 份/);
 await page.locator('#open-atlas').click();
 await page.waitForURL('**/map-lab/',{waitUntil:'commit'});
 await showColumn();
 assert.match(await outlook.textContent(),/本月行军粮已发足.*自给行军.*还缺 6 份/);
 assert.equal(await supply.count(),0);
 await page.locator('#language').click();
 await showColumn();
 assert.match(await outlook.textContent(),/march ration was covered.*still cut off.*shortfall of 6/);
 await page.locator('#save-slot').selectOption('3');
 await page.locator('#save').click();
 const receipt=()=>page.evaluate(()=>{
  const a=JSON.parse(localStorage.getItem('spqr-save-3')).armies.find(a=>a.id==='italy');
  return [a.provisions,a.fieldRations,a.morale,a.move.remaining,a.expeditionSupply.marchFed];
 });
 assert.deepEqual(await receipt(),[1,6000,62,6,true]);
 await page.locator('#advance').click();
 await page.locator('#load').click();
 await showColumn();
 assert.match(await outlook.textContent(),/Independent march.*Pack stock 1/);
 await page.locator('#advance').click();
 await page.locator('#save').click();
 assert.deepEqual(await receipt(),[0,5050,62,5,true]);
 console.log('March pack, half-ration debit and six-provision forecast survived the campaign handoff and atlas reload.');
 assert.deepEqual(errors,[]);
 console.log('Roman rations and levy weapons use finite local stock and persist in both campaign views.');
}finally{await browser.close()}
