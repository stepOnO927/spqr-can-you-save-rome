import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
try {
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const makeState=async seed=>page.evaluate(async seed=>{
  const [{newGame,tick},{configureStartingDifficulty},{strongmanIndependenceAssessment,attemptStrongmanIndependence}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/difficulty.js?v=world-main-merge-1'),import('/local-polities.js')]);
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:9});
  const chief=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.type==='strongman'&&entity.procedural&&state.regions.find(item=>item.id===entity.theater)?.owner==='caesar');
  if(!chief)throw Error('No host-controlled strongman');
  const village=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.sponsor===chief.id);
  chief.ruler.personality='ambitious';chief.strategy=5;chief.influence=90;chief.population=Math.max(chief.population,2400);chief.militia=400;chief.treasury=30;chief.food=20;chief.seed=seed;
  Object.assign(village.village,{agriculture:1,market:1,road:1,marketAccess:80,satisfaction:70,security:70,storedFood:20});state.factions.caesar.stability=30;
  if(!strongmanIndependenceAssessment(state,chief).ready)throw Error('Independence fixture is not eligible');
  const legal=chief.legalSovereign;
  if(seed===2000){state.month=8;tick(state);if(state.month!==9||!chief.lastIndependenceAttempt?.succeeded)throw Error('Normal yearly turn failed to found local polity');state.armies.push({id:'test-armistice-garrison',name:['Host garrison','宗主驻军'],owner:legal,region:chief.theater,men:6000,morale:70,skill:2,experience:0,commander:['Test','测试'],move:null,siege:null})}
  else {const result=attemptStrongmanIndependence(state,chief);if(!result.ok||result.succeeded)throw Error('Expected a failed independence attempt')}
  const mail=state.mail.messages.find(letter=>letter.context?.kind==='strongman_independence'&&letter.context.polityId===chief.id);
  if(!mail||mail.context.succeeded!==(seed===2000))throw Error('Dated independence mail is missing');
  return {state,id:chief.id,name:chief.name[0].toUpperCase(),legal};
 },seed);

 const failed=await makeState(4000);
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),failed.state);
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const marker=page.locator(`.city-marker[data-city="${failed.name}"]`);await marker.waitFor({state:'visible'});await marker.click();
 assert.match(await page.locator('#command-detail').innerText(),/independence attempt .* failed/);
 assert.equal(failed.state.factions[failed.id],undefined);

 const founded=await makeState(2000);
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),founded.state);
 await page.reload();await marker.waitFor({state:'visible'});await marker.click();
 const detail=await page.locator('#command-detail').innerText();assert.match(detail,/HOUSEHOLD COURT/);assert.match(detail,/declared independence/);assert.match(detail,/whole theater was not transferred/);assert.match(detail,/Household court accounts: treasury/);
 assert.equal(founded.state.regions.find(region=>region.id===founded.state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===founded.id).theater).owner,founded.legal);
 await page.locator('#save').click();const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.ok(saved.factions[founded.id]);assert.ok(saved.armies.some(army=>army.owner===founded.id&&army.men>0));
 await page.reload();await page.locator('#start-overlay:not([hidden])').waitFor();await page.locator('#start-load').click();await marker.waitFor({state:'visible'});await marker.click();
 assert.match(await page.locator('#command-detail').innerText(),/declared independence/);
 const reconcile=page.locator('#tribal-reconcile');assert.equal(await reconcile.isEnabled(),true);await reconcile.click();
 await page.locator('#advance').click();await page.locator('#advance').click();await page.locator('#save').click();
 const reconciled=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const court=reconciled.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===founded.id);
 assert.equal(court.lastReconciliation?.accepted,true);assert.equal(reconciled.wars.some(war=>war.includes(founded.id)&&war.includes(founded.legal)),false);
 assert.equal(reconciled.regions.find(region=>region.id===court.theater).owner,founded.legal);
 await marker.click();assert.match(await page.locator('#command-detail').innerText(),/courts made peace/);
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state})),reconciled);
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('#app').count(),1);
 const household=await page.evaluate(async()=>{
  const {newGame,tick}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('senate',{eurasia:true,seed:2258}),'expert',false,{localSeed:2258});
  for(let i=0;i<2;i++)tick(state,{autoplayPlayer:true});
  const chief=state.regions.find(r=>r.id==='italiaN').localEntities.find(e=>e.type==='strongman');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {id:chief.id,name:chief.name[0].toUpperCase()};
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded',timeout:60000});
 const householdMarker=page.locator(`.city-marker[data-city="${household.name}"]`);
 await householdMarker.click({timeout:60000});
 assert.match(await page.locator('#household-estate').innerText(),/rents 1 gold.*irrigation cost 10 gold and 2 food.*due in 3 mo/);
 await page.locator('#save').click();
 await page.reload({waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#start-load').click();
 await page.locator('#advance').click();
 await householdMarker.click({timeout:60000});
 assert.match(await page.locator('#household-estate').innerText(),/irrigation due in 2 mo/);
 await page.locator('#save').click();
 const ledger=await page.evaluate(id=>{
  const r=JSON.parse(localStorage.getItem('spqr-save-1')).regions.find(r=>r.id==='italiaN');
  const chief=r.localEntities.find(e=>e.id===id);
  const farm=r.localEntities.find(e=>e.sponsor===id);
  return [r.owner,chief.treasury,chief.food,farm.village.project.actor,farm.village.project.remaining];
 },household.id);
 assert.deepEqual(ledger,['senate',11,13,household.id,2]);
 console.log('A generated household funded its own irrigation. Atlas save and reload preserved the dated rents and two months of work remained after a turn.');
 assert.deepEqual(errors,[]);
 console.log('Failed and successful strongman bids, saved faction identity, and a funded two-month autonomous armistice preserve the host theater title.');
} finally {await browser.close()}
