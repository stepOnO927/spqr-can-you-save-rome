import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {forwardPostScenario} from './forward-post-scenario.mjs';

const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto('http://127.0.0.1:5173/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('.city-marker').first().waitFor();
 const compareCorridors=async shortPermit=>{
  await page.evaluate(async shortPermit=>{
   const {newGame}=await import('/engine.js?v=world-main-merge-1');
   const {generateOpeningLocalPolities}=await import('/local-polities.js');
   const {proposeAgreement}=await import('/agreements.js?v=world-main-merge-1');
   const {observeControl}=await import('/control-intelligence.js?v=world-main-merge-1');
   const state=newGame('caesar');state.wars=[];state.difficulty='expert';
   generateOpeningLocalPolities(state,'expert',3);
   const army=state.armies.find(unit=>unit.id==='xiii');army.region='syria';army.move=null;army.provisions=1;
   const home=state.regions.find(region=>region.id==='syria');home.owner='caesar';home.legalSovereign='caesar';home.administrativeStatus='integrated';
   observeControl(state);
   for(const [host,theaters] of [['senate',['anatolia']],['armenia',['armenia']],['parthia',['parthia','media']]]){
    state.relations[['caesar',host].sort().join(':')]=70;
    const result=proposeAgreement(state,'caesar',host,'military_access',{access:{permittedParty:'caesar',permittedTerritories:theaters}});
    if(!result.ok)throw Error(`Treaty setup failed: ${host}`);
    if(shortPermit&&host==='armenia')result.agreement.expiresAt=state.year*12+state.month+2;
   }
   const site=state.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id==='generated:armenia');
   site.access.caesar=state.year*12+state.month+20;
   site.foothold={owner:'caesar',level:1,stockFood:8,project:null};
   sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  },shortPermit);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.city-marker').first().waitFor();
  await page.locator('[data-army="xiii"]').first().dispatchEvent('click');
  await page.locator('.route-planner select').selectOption('media');
  await page.getByRole('button',{name:'COMPARE ROUTES'}).click();
 };
 const route=page.locator('.route-choice').filter({has:page.locator('strong', {hasText:'Armenia'})}).first();
 await compareCorridors(true);
 assert.match(await route.locator('.route-expiry').innerText(),/Expected at .*Armenia.*Renew passage/);
 assert.ok(await route.getByRole('button',{name:'START EXPEDITION'}).isDisabled());
 const alternative=page.locator('.route-choice').first();
 assert.match(await alternative.locator('strong').first().innerText(),/RECOMMENDED.*Median/);
 assert.ok(await alternative.getByRole('button',{name:'START EXPEDITION'}).isEnabled());
 console.log('Short Armenian passage disables the detour and leaves the direct route to Media available.');
 await compareCorridors(false);
 assert.equal(await route.locator('.route-expiry').count(),0);
 await route.locator('.route-brief summary').click();
 const brief=await route.locator('.route-brief').innerText();
 assert.match(brief,/Armenia.*own depot has food.*current capacity unreported.*depot food 8/s);
 assert.match(brief,/Leg-by-leg ration gap.*first gap is before Asia Minor/s,'the browser explains a real early shortage before the distant depot');
 await route.locator('.route-staging input:not(.route-auto-load)[value="armenia"]').check();
 await route.locator('.route-auto-load[value="armenia"]').check();
 await route.getByRole('button',{name:'START EXPEDITION'}).click();
 await page.locator('#save').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.deepEqual(saved.armies.find(unit=>unit.id==='xiii').expedition.stagingStops,['armenia']);
 assert.deepEqual(saved.armies.find(unit=>unit.id==='xiii').expedition.stagingAutoLoad,['armenia']);
 for(let month=0;month<18;month++){
  await page.locator('#advance').click();
  await page.locator('#save').click();
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  if(saved.armies.find(unit=>unit.id==='xiii').expedition?.reason==='staging')break;
 }
 const army=saved.armies.find(unit=>unit.id==='xiii');
 const armenia=saved.regions.find(region=>region.id==='armenia');
 const depot=armenia.localEntities.find(entity=>entity.id==='generated:armenia');
 assert.equal(army.region,'armenia');assert.equal(army.expedition.reason,'staging');
 assert.equal(army.provisions,8);assert.equal(depot.foothold.stockFood,0);
 assert.equal(armenia.owner,'armenia');assert.equal(depot.controller,depot.id);
 await page.evaluate(async state=>{
  const {terminateAgreement}=await import('/agreements.js?v=world-main-merge-1');
  const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('parthia'));
  if(!terminateAgreement(state,passage.id,'parthia',{mutual:true}).ok)throw Error('Passage revocation failed');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 },saved);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.city-marker').first().waitFor();
 await page.locator('[data-army="xiii"]').first().dispatchEvent('click');
 await page.getByRole('button',{name:'RECHECK AND RESUME'}).click();
 await page.locator('#save').click();
 const stopped=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(stopped.armies.find(unit=>unit.id==='xiii').expedition.reason,'permission');
 assert.equal(stopped.armies.find(unit=>unit.id==='xiii').region,'armenia');
 assert.equal(stopped.regions.find(region=>region.id==='armenia').owner,'armenia');
 assert.deepEqual(errors,[]);
 console.log('A Syrian Roman expedition used scoped passage across three courts, paused at a leased Armenian depot, loaded only eight stored food, preserved foreign sovereignty, and stopped when onward passage was revoked in a browser save.');
 const initial = await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {proposeAgreement}=await import('/agreements.js?v=world-main-merge-1');
  const {advanceExpeditionSupply,setLandSupplyPlan}=await import('/expedition-supply.js');
  function blockedConvoy() {
    const state = newGame('caesar');
    state.wars = [];
    state.difficulty = 'expert';
    const army = state.armies.find(a => a.id === 'xiii');
    army.region = 'galatia';
    const base = state.regions.find(r => r.id === 'egypt');
    Object.assign(base, {owner: 'caesar', legalSovereign: 'caesar', administrativeStatus: 'integrated'});
    for (const [host, territories] of [['senate',['syria','anatolia']], ['galatia',['galatia']], ['parthia',['parthia']], ['armenia',['armenia']]]) {
      state.relations[['caesar', host].sort().join(':')] = 70;
      const access = {permittedParty: 'caesar', permittedTerritories: territories};
      if (!proposeAgreement(state, 'caesar', host, 'military_access', {priorConsent: true, access}).ok) throw Error('Passage refused by ' + host);
    }
    advanceExpeditionSupply(state);
    setLandSupplyPlan(state, army.id, 1, true);
    state.agreements.find(a => a.type === 'military_access' && a.parties.includes('senate')).terms.access.permittedTerritories = ['syria'];
    state.month++;
    advanceExpeditionSupply(state);
    return state;
  }
  const state=blockedConvoy();
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {treasury:state.factions.caesar.treasury,food:state.factions.caesar.food};
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-army="xiii"]').first().dispatchEvent('click');
 const diversion=page.locator('#command-detail .land-detour');
 assert.match(await diversion.innerText(),/2 food stranded at Syria.*Syria → Mesopotamian theater → Armenia → Western Galatia/s);
 await diversion.getByRole('button',{name:'DIVERT · 4 treasury · 3 months'}).click();
 await page.locator('#save-slot').selectOption('2');
 await page.locator('#save').click();
 const diverted=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 const convoy=diverted.armies.find(unit=>unit.id==='xiii').landSupplyCargo.shipments[0];
 assert.deepEqual(convoy.route,['egypt','syria','parthia','armenia','galatia']);
 assert.deepEqual([convoy.leg,convoy.food,convoy.blockedMonths],[1,2,0]);
 assert.equal(diverted.factions.caesar.treasury,initial.treasury-4);
 assert.equal(diverted.factions.caesar.food,initial.food);
 await page.locator('#load').click();
 await page.locator('[data-army="xiii"]').first().dispatchEvent('click');
 assert.equal(await diversion.count(),0);
 assert.match(await page.locator('#command-detail .land-cargo-route').innerText(),/2 food in transit · Syria → Mesopotamian theater → Armenia → Western Galatia/);
 await page.locator('#map-mode').selectOption('expedition');
 assert.match(await page.locator('#map-mode-details').innerText(),/Land cargo in transit.*Syria → Western Galatia/s);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const state=newGame('caesar');
  state.regions.find(r=>r.id==='cisalpine').supply=1;
  state.armies.find(a=>a.id==='xiii').men=20000;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-army="xiii"]').first().dispatchEvent('click');
 assert.match(await page.locator('#command-detail .field-rations').innerText(),/2\/4 rations for 4 treasury.*Short by 2/);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {proposeAgreement}=await import('/agreements.js?v=world-main-merge-1');
  const {advanceExpeditionSupply}=await import('/expedition-supply.js');
  const state=configureStartingDifficulty(newGame('parthia',{eurasia:true,seed:49}),'expert',false,{localSeed:49});
  for(const target of ['yuezhi','puli','shache']){
   state.relations[[target,state.player].sort().join(':')]=70;
   if(!proposeAgreement(state,state.player,target,'military_access').ok)throw Error('Passage unavailable at '+target);
  }
  Object.assign(state.armies.find(a=>a.id==='parthiaarmy'),{region:'puli',men:1000});
  Object.assign(state.factions.parthia,{food:100,treasury:100});
  state.month=11;
  advanceExpeditionSupply(state);
  state.month=12;
  advanceExpeditionSupply(state);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-army="parthiaarmy"]').first().dispatchEvent('click');
 const thaw=/Pamir pass closed until March · 3 months remaining · includes 2 months waiting for thaw/;
 assert.match(await page.locator('#command-detail .land-cargo-route').innerText(),thaw);
 assert.equal(await page.locator('#command-detail .land-detour').count(),0);
 await page.locator('#map-mode').selectOption('expedition');
 const winterLedger=page.locator('#map-mode-details button').filter({hasText:'Land cargo in transit'}).first();
 assert.match(await winterLedger.innerText(),thaw);
 await winterLedger.dispatchEvent('click');
 assert.match(await page.locator('#command-detail .land-cargo-route').innerText(),thaw);
 console.log('December Pamir wait and three-month ETA agreed in the atlas ledger and army panel after handoff.');
 for(const stocked of [false,true]){
  await page.evaluate(async stocked=>{
   const {newGame,provisionRomanArmy}=await import('/engine.js?v=world-main-merge-1');
   const state=newGame('caesar');
   state.wars=[];state.month=3;
   Object.assign(state.armies.find(a=>a.id==='xiii'),{men:1500,provisions:5});
   if(stocked&&!provisionRomanArmy(state,'caesar','xiii',1).ok)throw Error('No local provisions');
   sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  },stocked);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('[data-army="xiii"]').first().dispatchEvent('click');
  await page.locator('.route-planner select').selectOption('narbo');
  await page.getByRole('button',{name:'COMPARE ROUTES'}).click();
  const alpine=page.locator('.route-choice').first();
  await alpine.locator('.route-brief summary').click();
  const estimate=await alpine.locator('.route-brief').innerText();
  assert.match(estimate,/suggest 6 food over 3 months/);
  if(!stocked)assert.match(estimate,/Leg-by-leg ration gap.*about 1 food short/s);
  else{
   assert.doesNotMatch(estimate,/Leg-by-leg ration gap|carried provisions below first-leg estimate/);
   assert.match(estimate,/6000 soldier-months carried, 750 used on known legs, 5250 left/);
   await alpine.getByRole('button',{name:'START EXPEDITION'}).click();
   for(let month=0;month<3;month++)await page.locator('#advance').click();
   await page.locator('#save-slot').selectOption('3');
   await page.locator('#save').click();
   const army=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-3')).armies.find(a=>a.id==='xiii'));
   assert.deepEqual([army.region,army.provisions,army.fieldRations,army.provisionsUsed],['narbo',0,5250,750]);
  }
 }
 console.log('Alpine route: a real market batch covered the one-food gap. The ledger and saved arrival both show 750 soldier-months spent, 5250 left.');
 await page.evaluate(async()=>{
  const {newGame,tick}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('senate',{eurasia:true,seed:1}),'expert',false,{localSeed:1});
  for(let m=0;m<12;m++)tick(state,{autoplayPlayer:true});
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#save-slot').selectOption('1');
 await page.locator('#save').click();
 const senateOrder=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).armies.find(a=>a.id==='italy').expedition);
 assert.deepEqual(senateOrder.nodes,['cisalpine','narbo','gaul']);
 assert.equal(senateOrder.homeRoadTarget,'caesar');
 await page.locator('#load').click();
 await page.locator('#advance').click();
 await page.locator('#save').click();
 const secondLeg=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).armies.find(a=>a.id==='italy'));
 assert.equal(secondLeg.region,'narbo');
 assert.equal(secondLeg.move.to,'gaul');
 assert.equal(secondLeg.move.provisionCost,15);
 console.log('The autonomous Senate order survived atlas save and reload and continued to Gaul with a 15-ration second leg.');
 // Start without either permit or a prepared camp. Use the browser's
 // simulation for the first ten months, then the atlas controls for delivery.
 await page.evaluate(async state=>{
  const {tick}=await import('/engine.js?v=world-main-merge-1');
  for(let month=0;month<10;month++)tick(state);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 },forwardPostScenario());
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.city-marker').first().waitFor();
 await page.locator('#save-slot').selectOption('3');
 const easternSave=async()=>{
  await page.locator('#save').click();
  return page.evaluate(()=>{
   const s=JSON.parse(localStorage.getItem('spqr-save-3'));
   const camp=s.regions.find(r=>r.id==='galatia').localEntities.find(e=>e.id==='generated:galatia').foothold;
   const army=s.armies.find(a=>a.id==='xiii');
   const guard=s.armies.find(a=>a.expedition?.forwardPost==='parthia');
   return {stock:camp.stockFood,shipment:camp.shipments[0]?.food,guard:guard?.men,
    site:guard?.expedition.localObjectiveId,move:army.move?.to,stops:army.expedition?.stagingAutoLoad};
  });
 };
 const beforeDelivery=await easternSave();
 assert.equal(beforeDelivery.site,'generated:galatia');
 assert.deepEqual([beforeDelivery.guard,beforeDelivery.stock,beforeDelivery.shipment],[1250,0,8]);
 assert.ok(!beforeDelivery.move);
 await page.locator('#load').click();
 await page.locator('#advance').click();
 const inTransit=await easternSave();
 assert.equal(inTransit.stock,0);
 assert.ok(!inTransit.move);
 await page.locator('#advance').click();
 const staged=await easternSave();
 assert.equal(staged.stock,5);
 assert.equal(staged.move,'galatia');
 assert.deepEqual(staged.stops,['galatia']);
 console.log('Atlas slot 3 retained the new field post and eight paid rations in transit. The main column waited for delivery before marching.');
 {
  // Let the same unprepared scenario play until the second construction
  // project. The real atlas must preserve the crew, convoy and final credit.
  const handoff=async(state,months)=>{
   await page.evaluate(async({state,months})=>{
    const {tick}=await import('/engine.js?v=world-main-merge-1');
    for(let n=0;n<months;n++)tick(state);
    sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
   },{state,months});
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('.city-marker').first().waitFor();
   await page.locator('#save-slot').selectOption('3');
  };
  const readAtlasState=async()=>{
   await page.locator('#save').click();
   return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-3')));
  };
  const merv=state=>state.regions.find(r=>r.id==='merv');
  const depot=state=>merv(state).localEntities.find(e=>e.id==='generated:merv').foothold;
  const legion=state=>state.armies.find(a=>a.id==='xiii');
  const light=forwardPostScenario();
  legion(light).provisions=10;
  await handoff(light,12);
  const departing=await readAtlasState();
  assert.deepEqual([legion(departing).provisions,legion(departing).move.provisionCost,departing.factions.caesar.food],[9,10,30]);
  await page.locator('#load').click();
  await page.locator('#advance').click();
  const loaded=await readAtlasState();
  assert.deepEqual([legion(loaded).provisions,legion(loaded).move.remaining,loaded.factions.caesar.food],[12,1,18]);
  console.log('Galatia: the atlas restored nine carried rations before a ten-ration march. Month one loaded eight from home and consumed five.');
  await handoff(forwardPostScenario(),75);
  const building=await readAtlasState();
  assert.deepEqual([legion(building).region,legion(building).move?.to,depot(building).project.remaining],['merv',undefined,1]);
  await page.locator('#load').click();
  await page.locator('#advance').click();
  const dispatch=await readAtlasState();
  const freight=depot(dispatch).shipments[0];
  assert.deepEqual(freight.route,['anatolia','armenia','parthia','media','hecatompylos','aria','merv']);
  assert.deepEqual([depot(dispatch).level,depot(dispatch).stockFood,freight.remaining,freight.transportCost,legion(dispatch).move.to],[1,0,12,14,'aria']);
  await handoff(dispatch,11);
  const pending=await readAtlasState();
  assert.deepEqual([depot(pending).stockFood,depot(pending).shipments[0].remaining],[0,1]);
  await page.locator('#load').click();
  await page.locator('#advance').click();
  const delivered=await readAtlasState();
  assert.deepEqual([merv(delivered).owner,merv(delivered).legalSovereign,depot(delivered).stockFood,depot(delivered).shipments.length],['caesar','parthia',4,0]);
  console.log('Merv: the sole crew completed the second post. The atlas saved and resumed a paid six-leg shipment, crediting four food only after twelve months.');
 }
 // Hand the Senate back to the player while Egypt's first convoy is still on the road.
 await page.evaluate(async()=>{
  const {newGame,tick}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('senate',{eurasia:true,seed:41}),'expert',false,{localSeed:41});
  for(let month=1;month<=16;month++)tick(state,{autoplayPlayer:true});
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.city-marker').first().waitFor();
 await page.locator('#save-slot').selectOption('3');
 for(let month=16;month<=22;month++){
  if(month>16)await page.locator('#advance').click();
  await page.locator('#save').click();
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-3')));
  const guard=state.armies.find(a=>a.owner==='egypt'&&a.expedition?.surveyPost==='anatolia');
  const host=state.regions.find(r=>r.id==='syria');
  const base=host.localEntities.find(e=>e.id===guard.expedition.localObjectiveId).foothold;
  const lead=state.world.localGuideMissions?.find(m=>m.actor==='egypt');
  const intro=state.world.neighborIntroductions?.find(m=>m.actor==='egypt');
  assert.equal(host.owner,'senate');
  if(month===16)assert.deepEqual([base.shipments[0].food,base.stockFood],[12,0]);
  if(month===17)assert.deepEqual([guard.provisions,base.stockFood,lead.status],[4,4,'pending']);
  if(month===20)assert.deepEqual([lead.status,state.localDiscovery.egypt[lead.found].level,intro.status],['complete',2,'pending']);
  if(month===16||month===20)await page.locator('#load').click();
  if(month===22){
   assert.deepEqual([state.localDiscovery.egypt[lead.found].level,intro.status,guard.move.to,guard.provisions],[3,'complete','egypt',4]);
   assert.equal(intro.found,lead.found);
   assert.ok(!base);
  }
 }
 console.log('Egyptian survey: ordinary opening, paid Syrian station, delivered cargo, guide, same-lead introduction and withdrawal after two atlas reloads.');
 assert.deepEqual(errors,[]);
 console.log('Paid land detour at Syria retained its current leg and ration after reload. A village offered only two of four required rations.');
}finally{await browser.close()}
