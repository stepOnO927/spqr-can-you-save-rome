import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,startExpedition,resumeExpedition,cancelExpedition,tick,upgradeSave} from '../engine.js';
import {generateOpeningLocalPolities,localContactQuote,offerLocalContact} from '../local-polities.js';
import {proposeAgreement,terminateAgreement} from '../agreements.js';
import {observeControl} from '../control-intelligence.js';
import {planExpeditionPassage,requestExpeditionPassage} from '../supply-diplomacy.js';
import {setBorderPolicy} from '../border-access.js';
import {planRoutes} from '../route-planner.js';
import {armyExpeditionSupply} from '../expedition-supply.js';
import {footholdConnected,footholdQuote,footholdShipmentQuote,footholdRationLoadQuote,loadArmyAtFoothold,startFoothold,stockFoothold,abandonFoothold,chooseAiFootholdShipment} from '../foothold.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js';

function easternScenario(player='caesar',{prebuiltDepot=true,localSeed=3,passage=true}={}){
 const state=newGame(player);state.wars=[];state.difficulty='expert';
 generateOpeningLocalPolities(state,'expert',localSeed);
 const army=state.armies.find(unit=>unit.id==='xiii');army.region='syria';army.move=null;army.provisions=1;
 const home=state.regions.find(region=>region.id==='syria');
 home.owner='caesar';home.legalSovereign='caesar';home.administrativeStatus='integrated';
 observeControl(state);
 for(const [host,theaters] of [['senate',['anatolia']],['armenia',['armenia']],['parthia',['parthia','media']]]){
  state.relations[['caesar',host].sort().join(':')]=70;
  if(passage)assert.equal(proposeAgreement(state,'caesar',host,'military_access',{access:{permittedParty:'caesar',permittedTerritories:theaters}}).ok,true);
 }
 const site=state.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id==='generated:armenia');
 // This alternate-history fixture starts after a local lease and camp have
 // been obtained. The host retains its own legal title and local ruler.
 if(prebuiltDepot){
  site.access.caesar=state.year*12+state.month+20;
  site.foothold={owner:'caesar',level:1,stockFood:8,project:null};
 }
 return {state,army,site};
}

test('a foreign passage treaty carries paid army food only while the corridor remains open',()=>{
 const {state,army}=easternScenario('caesar',{prebuiltDepot:false});
 state.factions.caesar.food=100;state.factions.caesar.treasury=100;
 army.region='anatolia';
 const funded=armyExpeditionSupply(state,army);
 assert.deepEqual(funded.route,['syria','anatolia']);
 assert.deepEqual([funded.status,funded.food,funded.treasury],['land_supply',2,4]);
 const senatePassage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('senate'));
 assert.equal(terminateAgreement(state,senatePassage.id,'senate',{mutual:true}).ok,true);
 assert.notEqual(armyExpeditionSupply(state,army).status,'land_supply');
});

test('an earned Armenian lease funds a real camp and convoy before a multi-court expedition',()=>{
 const {state,army,site}=easternScenario('caesar',{prebuiltDepot:false});
 state.factions.caesar.treasury=200;
 state.factions.caesar.food=100;
 assert.equal(site.foothold==null,true);
 assert.equal(footholdQuote(state,site.id).reason,'no_rights');
 assert.equal(offerLocalContact(state,site.id,'caesar','access').reason,'no_contact');
 assert.equal(startExpedition(state,army.id,['syria','anatolia'],'caesar').ok,true);
 for(let month=0;month<6&&army.region!=='anatolia';month++)tick(state);
 assert.equal(army.region,'anatolia');
 const blocked=upgradeSave(structuredClone(state));
 const senatePassage=blocked.agreements.find(item=>item.type==='military_access'&&item.parties.includes('senate'));
 assert.equal(terminateAgreement(blocked,senatePassage.id,'senate',{mutual:true}).ok,true);
 assert.equal(localContactQuote(blocked,site.id,'caesar','access').reason,'no_contact','a foreign army without passage cannot launch a local envoy');
 const traveling=upgradeSave(structuredClone(state));
 traveling.armies.find(unit=>unit.id===army.id).move={to:'armenia',remaining:1};
 assert.equal(localContactQuote(traveling,site.id,'caesar','access').reason,'no_contact','a moving army cannot launch a local envoy');
 site.seed=0; // Make the local court's ordinary seeded decision repeatable.
 const offer=offerLocalContact(state,site.id,'caesar','access');
 assert.equal(offer.ok,true,JSON.stringify(offer));
 for(let month=0;month<2;month++)tick(state);
 assert.equal(site.lastOutcome.accepted,true);
 assert.ok(site.access.caesar>state.year*12+state.month);
 const approach=planRoutes(state,army.id,'armenia').routes.find(item=>item.nodes.join(':')==='anatolia:armenia');
 assert.ok(approach);
 assert.equal(startExpedition(state,army.id,approach.nodes,'caesar').ok,true);
 for(let month=0;month<12&&army.region!=='armenia';month++)tick(state);
 assert.equal(army.region,'armenia');
 assert.equal(footholdConnected(state,site.id,'caesar'),true);
 assert.equal(footholdQuote(state,site.id).level,1);
 const before={treasury:state.factions.caesar.treasury,food:state.factions.caesar.food};
 assert.equal(startFoothold(state,site.id,'caesar').ok,true);
 assert.equal(state.factions.caesar.treasury,before.treasury-8);
 assert.equal(state.factions.caesar.food,before.food-3);
 tick(state);
 assert.equal(site.foothold.level,1);
 const delivery=footholdShipmentQuote(state,site.id,'caesar',8);
 assert.equal(delivery.ok,true);
 assert.ok(delivery.route.nodes.length>=3);
 assert.equal(stockFoothold(state,site.id,'caesar',8).ok,true);
 assert.equal(site.foothold.stockFood,0);
 for(let month=0;month<delivery.route.months;month++)tick(state);
 assert.equal(site.foothold.stockFood,8);
 const saved=upgradeSave(structuredClone(state));
 assert.equal(validPlayableCampaign(saved),true);
 assert.equal(saved.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id===site.id).foothold.stockFood,8);
 assert.equal(state.regions.find(region=>region.id==='armenia').owner,'armenia');
 assert.equal(site.legalSovereign,site.id);
 const quote=footholdRationLoadQuote(state,site.id,army.id,'caesar');
 assert.equal(quote.ok,true);
 assert.equal(quote.max,8);
 assert.equal(loadArmyAtFoothold(state,site.id,army.id,quote.max,'caesar').ok,true);
 assert.equal(army.provisions,8);
 assert.equal(site.foothold.stockFood,0);
 const east=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='armenia:parthia:media');
 assert.ok(east);
 assert.equal(startExpedition(state,army.id,east.nodes,'caesar').ok,true);
 const marching=upgradeSave(structuredClone(state));
 assert.equal(marching.armies.find(unit=>unit.id===army.id).provisions,8);
 for(let month=0;month<30&&army.region!=='media';month++)tick(state);
 assert.equal(army.region,'media');
 assert.equal(state.regions.find(region=>region.id==='media').owner,'parthia');
 if(site.foothold)assert.equal(abandonFoothold(state,site.id,'caesar').ok,true);
 assert.equal(site.foothold,null);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

function aiEasternScenario(localSeed=3,options={}){
 const {state,army,site}=easternScenario('senate',{localSeed,...options});
 const syria=state.regions.find(region=>region.id==='syria'),anatolia=state.regions.find(region=>region.id==='anatolia');
 syria.owner='senate';syria.legalSovereign='senate';syria.administrativeStatus='integrated';
 anatolia.owner='caesar';anatolia.legalSovereign='caesar';anatolia.administrativeStatus='integrated';
 army.region='anatolia';observeControl(state);
 state.wars=[['caesar','parthia']];
 return {state,army,site};
}

function aiDepotNetworkScenario(localSeed=3,{passage=true}={}){
 const {state,army,site}=aiEasternScenario(localSeed,{passage});
 army.provisions=14;army.morale=85;
 state.relations['caesar:galatia']=70;
 if(passage)assert.equal(proposeAgreement(state,'caesar','galatia','military_access',{access:{permittedParty:'caesar',permittedTerritories:['galatia']}}).ok,true);
 const galatia=state.regions.find(region=>region.id==='galatia').localEntities.find(entity=>entity.id==='generated:galatia');
 galatia.access.caesar=state.year*12+state.month+20;
 galatia.foothold={owner:'caesar',level:1,stockFood:10,project:null};
 return {state,army,armenia:site,galatia};
}

function unlicensedNetwork(seed=3){
 const ctx=aiDepotNetworkScenario(seed,{passage:false});
 ctx.state.factions.caesar.treasury=550;
 for(const site of [ctx.galatia,ctx.armenia])site.access.caesar+=24;
 return ctx;
}

const passageLetters=state=>(state.world.agreementLetters||[]).filter(l=>l.actor==='caesar'&&l.type==='military_access');
const depotRoad=(state,army)=>planRoutes(state,army.id,'parthia').routes.find(r=>r.nodes.join(':')==='anatolia:galatia:armenia:parthia');

for(const seed of [3,5])test('expert court obtains both permits, waits out winter and marches with '+(seed===3?'one surviving post':'both posts')+' after reload',()=>{
 let {state}=unlicensedNetwork(seed);
 const unit=()=>state.armies.find(a=>a.id==='xiii');
 const post=id=>state.regions.find(r=>r.id===id).localEntities.find(e=>e.id==='generated:'+id);
 assert.equal(depotRoad(state,unit()).status,'requires_permission');
 const visits=new Set();
 const arrival=seed===5?25:24; // One extra month for the second Galatian bid.
 for(let month=1;month<=arrival;month++){
  tick(state);
  if([4,10,12].includes(month)){
   state=upgradeSave(JSON.parse(JSON.stringify(state)));
   assert.equal(validPlayableCampaign(state),true);
  }
  visits.add(unit().region);
  if(month<=11){
   assert.equal(unit().region,'anatolia');
   assert.ok(!unit().move&&!unit().expedition);
   assert.equal(unit().provisions,14);
  }
  const letters=passageLetters(state);
  if(month===4||month===10){
   assert.equal(letters.at(-1).phase,'return');
   assert.equal(letters.at(-1).status,'pending');
   assert.equal(letters.length,month===4?1:2);
  }
  if(month===11){
   assert.deepEqual(letters.map(l=>[l.target,l.status,l.phase,l.access]),['galatia','armenia'].map(id=>
    [id,'accepted','delivered',{permittedParty:'caesar',permittedTerritories:[id]}]));
   assert.ok(letters[1].sent.month>=letters[0].delivered.month);
   assert.equal(depotRoad(state,unit()).status,'blocked');
  }
  if(month===12){
   assert.deepEqual(unit().expedition.nodes,['anatolia','galatia','armenia','parthia']);
   assert.deepEqual(unit().expedition.stagingAutoLoad,seed===3?['armenia']:['galatia','armenia']);
   assert.equal(unit().move.to,'galatia');
  }
  if(month===14){
   if(seed===3)assert.equal(post('galatia').lastFootholdLoss.stockFood,10);
   else assert.equal(post('galatia').foothold.stockFood,0);
   assert.equal(unit().provisions,seed===3?8:18);
  }
  if(seed===5&&month===14)assert.deepEqual([unit().expedition.reason,unit().fieldRations],['staging',6000]);
  if(seed===5&&month===15)assert.deepEqual([unit().move.to,unit().fieldRations],['armenia',12000]);
  if(month===arrival-4){
   assert.equal(unit().region,'armenia');
   assert.equal(post('armenia').foothold.stockFood,0);
   assert.equal(unit().provisions,8);
  }
 }
 assert.deepEqual([...visits],['anatolia','galatia','armenia','parthia']);
 assert.ok(unit().men>0&&unit().men<7200);
 assert.equal(unit().expedition.reason,'battle');
 assert.equal(validPlayableCampaign(state),true);
});

test('a refusal is delivered before the court gives up the two-permit road',()=>{
 const {state,army}=unlicensedNetwork();
 state.seed=6;
 for(let month=0;month<10;month++)tick(state);
 assert.deepEqual(passageLetters(state).map(l=>[l.target,l.status]),[['galatia','refused']]);
 assert.equal(army.region,'anatolia');
 assert.ok(!army.expedition&&!army.move);
 assert.equal(planExpeditionPassage(state,army,depotRoad(state,army)),null);
});

test('pre-departure diplomacy budgets both courts, charges one courier and never duplicates a pending request',()=>{
 const {state,army}=unlicensedNetwork();
 const road=depotRoad(state,army);
 const plan=()=>planExpeditionPassage(state,army,road);
 const send=()=>requestExpeditionPassage(state,army,[road]);
 state.factions.caesar.treasury=35;
 assert.equal(plan(),null);
 state.factions.caesar.treasury=36;
 assert.equal(planExpeditionPassage(state,army,road,21),null);
 assert.deepEqual(plan().requests.map(r=>r.target),['galatia','armenia']);
 assert.equal(send(),true);
 const after=state.factions.caesar.treasury;
 assert.equal(after,36-2-Number(!!passageLetters(state)[0].endorsement));
 assert.equal(plan().waiting,true);
 assert.equal(send(),true);
 assert.equal(passageLetters(state).length,1);
 assert.equal(state.factions.caesar.treasury,after);
 assert.ok(!army.move&&!army.expedition);
});

test('expedition requests require reports, reachable stores, first-leg food and sufficient diplomatic skill',()=>{
 const {state,army,armenia,galatia}=unlicensedNetwork();
 const plan=()=>planExpeditionPassage(state,army,depotRoad(state,army));
 state.difficulty='hard';
 assert.equal(plan(),null);
 state.difficulty='expert';
 army.provisions=1;
 assert.equal(plan(),null);
 army.provisions=14;
 galatia.foothold.stockFood=0;
 armenia.access.caesar=state.year*12+state.month+10;
 assert.equal(plan(),null);
 armenia.access.caesar+=30;
 assert.equal(plan().requests.length,2);
 state.relations['armenia:caesar']=17;
 assert.equal(plan().requests[1].compensation,4);
 state.relations['armenia:caesar']=5;
 assert.equal(plan(),null);
 state.relations['armenia:caesar']=70;
 const hidden=state.regions.find(r=>r.id==='galatia');
 const expected=plan();
 hidden.owner='senate';
 assert.deepEqual(plan(),expected,'a hidden change does not reveal the new host');
 const previousRoad=depotRoad(state,army);
 delete state.controlKnowledge.caesar.galatia;
 assert.equal(planExpeditionPassage(state,army,previousRoad),null);
 assert.equal(plan(),null);
});

test('one host gets a single scoped request for both districts and an existing narrower grant is respected',()=>{
 const {state,army}=unlicensedNetwork();
 const reported=state.controlKnowledge.caesar;
 reported.armenia={...reported.galatia};
 const road=depotRoad(state,army);
 state.difficulty='hard';
 const plan=planExpeditionPassage(state,army,road);
 assert.deepEqual(plan.requests,[{target:'galatia',territories:['galatia','armenia'],compensation:0}]);
 const access={permittedParty:'caesar',permittedTerritories:['galatia']};
 assert.equal(proposeAgreement(state,'caesar','galatia','military_access',{access}).ok,true);
 assert.equal(planExpeditionPassage(state,army,depotRoad(state,army)),null);
 assert.equal(passageLetters(state).length,0);
});

test('a leased Armenian depot can stage a lawful Syria-to-Media expedition without revealing host capacity',()=>{
 const {state,army,site}=easternScenario();
 assert.equal(footholdConnected(state,site.id,'caesar'),true);
 const route=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='syria:anatolia:armenia:parthia:media');
 assert.equal(route.status,'treaty');
 const stop=route.brief.staging.find(item=>item.theater==='armenia');
 assert.deepEqual([stop.kind,stop.depotId,stop.storedFood,stop.currentCapacity],['depot',site.id,8,null]);
 assert.equal(stop.currentSupply,'depot_stock');
 assert.equal(startExpedition(state,army.id,route.nodes,'caesar',{stagingStops:['armenia'],stagingAutoLoad:['armenia']}).ok,true);
 for(let month=0;month<18&&army.expedition.reason!=='staging';month++)tick(state);
 assert.equal(army.region,'armenia');assert.equal(army.expedition.reason,'staging');
 assert.equal(army.provisions,8);assert.equal(site.foothold.stockFood,0,'only stored food is loaded');
 assert.equal(state.regions.find(region=>region.id==='armenia').owner,'armenia');
 assert.equal(site.controller,site.id);assert.equal(site.legalSovereign,site.id);
 const saved=upgradeSave(structuredClone(state));
 assert.equal(saved.armies.find(unit=>unit.id===army.id).expedition.reason,'staging');
 assert.equal(saved.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id===site.id).foothold.stockFood,0);
});

test('an expired local lease or empty store cannot be planned as a foreign staging depot',()=>{
 const {state,army,site}=easternScenario();
 const staging=()=>planRoutes(state,army.id,'media').routes.find(item=>item.nodes.includes('armenia')).brief.staging;
 site.access.caesar=state.year*12+state.month;
 assert.equal(staging().some(item=>item.theater==='armenia'),false);
 site.access.caesar+=20;site.foothold.stockFood=0;
 assert.equal(staging().some(item=>item.theater==='armenia'),false);
});

test('a host ending passage after departure stops the expedition before its border',()=>{
 const {state,army,site}=easternScenario();
 const route=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='syria:anatolia:armenia:parthia:media');
 assert.equal(startExpedition(state,army.id,route.nodes,'caesar',{stagingStops:['armenia'],stagingAutoLoad:['armenia']}).ok,true);
 const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('armenia'));
 assert.equal(terminateAgreement(state,passage.id,'armenia',{mutual:true}).ok,true);
 for(let month=0;month<12&&army.expedition.reason!=='permission';month++)tick(state);
 assert.equal(army.expedition.reason,'permission');
 assert.equal(army.region,'anatolia');
 assert.equal(site.foothold.stockFood,8);
 assert.equal(state.regions.find(region=>region.id==='armenia').owner,'armenia');
});

test('loss of a local depot lease cannot create free rations during an active expedition',()=>{
 const {state,army,site}=easternScenario();
 const route=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='syria:anatolia:armenia:parthia:media');
 assert.equal(startExpedition(state,army.id,route.nodes,'caesar',{stagingStops:['armenia'],stagingAutoLoad:['armenia']}).ok,true);
 site.access.caesar=state.year*12+state.month;
 for(let month=0;month<18&&army.expedition.reason!=='staging';month++)tick(state);
 assert.equal(army.region,'armenia');
 assert.equal(army.expedition.reason,'staging');
 assert.equal(site.foothold,null);
 assert.equal(site.lastFootholdLoss.stockFood,8);
 assert.ok(army.provisions<8);
 const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('parthia'));
 assert.equal(terminateAgreement(state,passage.id,'parthia',{mutual:true}).ok,true);
 assert.equal(resumeExpedition(state,army.id,'caesar').ok,false);
 assert.equal(army.expedition.reason,'permission');
 assert.equal(army.region,'armenia');
});

test('an expedition can be abandoned at a foreign depot without annexation or a food refund',()=>{
 const {state,army,site}=easternScenario();
 const route=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='syria:anatolia:armenia:parthia:media');
 assert.equal(startExpedition(state,army.id,route.nodes,'caesar',{stagingStops:['armenia']}).ok,true);
 for(let month=0;month<18&&army.expedition.reason!=='staging';month++)tick(state);
 assert.equal(army.region,'armenia');
 assert.equal(army.expedition.reason,'staging');
 assert.equal(site.foothold.stockFood,8);
 assert.equal(cancelExpedition(state,army.id,'caesar').ok,true);
 const food=state.factions.caesar.food;
 assert.equal(abandonFoothold(state,site.id,'caesar').ok,true);
 assert.equal(state.factions.caesar.food,food);
 assert.equal(site.foothold,null);
 assert.equal(site.lastFootholdLoss.stockFood,8);
 assert.equal(site.lastFootholdLoss.reason,'abandoned');
 assert.equal(state.regions.find(region=>region.id==='armenia').owner,'armenia');
 const saved=upgradeSave(structuredClone(state));
 assert.equal(saved.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id===site.id).foothold,null);
});

test('a seeded eastern frontier remains coherent through 120 monthly turns and a save reload',()=>{
 const {state,army,site}=easternScenario();
 const originalRegionCount=state.regions.length;
 const originalSiteCount=state.regions.flatMap(region=>region.localEntities||[]).length;
 const ids=new Set(state.regions.flatMap(region=>(region.localEntities||[]).map(entity=>entity.id)));
 assert.equal(ids.size,originalSiteCount,'opening sites have unique persistent IDs');
 const route=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='syria:anatolia:armenia:parthia:media');
 assert.equal(startExpedition(state,army.id,route.nodes,'caesar',{stagingStops:['armenia'],stagingAutoLoad:['armenia']}).ok,true);
 for(let month=0;month<120;month++){
  tick(state);
  const monthIds=new Set();
  for(const region of state.regions){
   assert.ok(state.factions[region.owner],`month ${month+1}: ${region.id} has a real controller`);
   for(const entity of region.localEntities||[]){
    assert.ok(ids.has(entity.id),`month ${month+1}: ${entity.id} is a known site`);
    assert.equal(monthIds.has(entity.id),false,`month ${month+1}: ${entity.id} is not duplicated`);
    monthIds.add(entity.id);
    const stock=entity.foothold?.stockFood??0;
    assert.ok(Number.isFinite(stock)&&stock>=0,`month ${month+1}: ${entity.id} has finite stored food`);
   }
  }
  assert.equal(monthIds.size,originalSiteCount,`month ${month+1}: no settlement vanished or multiplied`);
 }
 assert.equal(state.regions.length,originalRegionCount);
 assert.equal(state.regions.flatMap(region=>region.localEntities||[]).length,originalSiteCount);
 assert.equal(state.year,-39);assert.equal(state.month,1);
 assert.equal(state.regions.find(region=>region.id==='armenia').legalSovereign,'armenia','a leased depot does not annex its host');
 assert.ok((site.foothold?.stockFood??site.lastFootholdLoss?.stockFood??0)<=8,'a depot does not replenish its initial shipment for free');
 assert.equal(validPlayableCampaign(state),true);
 const loaded=upgradeSave(structuredClone(state));
 assert.equal(validPlayableCampaign(loaded),true);
 assert.deepEqual(loaded.armies.find(unit=>unit.id===army.id).expedition,army.expedition);
 assert.equal(inspectState(loaded).some(item=>item.severity==='error'),false);
});

test('an AI court travels through a lawful Armenian depot and pays for real resupply',()=>{
 const {state,army,site}=aiEasternScenario();
 const visited=new Set();
 for(let month=0;month<24;month++){
  tick(state);
  visited.add(army.region);
  if(month===11){
   const loaded=upgradeSave(structuredClone(state));
   assert.equal(loaded.armies.find(unit=>unit.id===army.id).region,'armenia');
   assert.equal(loaded.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id===site.id).foothold.stockFood,6);
  }
 }
 assert.ok(visited.has('armenia')&&visited.has('parthia')&&visited.has('media'),'the AI crossed three actual theaters over monthly travel time');
 assert.equal(army.region,'media');
 assert.equal(site.lastFootholdLoss.stockFood,6,'two stored rations were spent on the army, not recreated');
 assert.equal(site.foothold,null,'the foreign lease expires instead of becoming a permanent base');
 assert.equal(state.regions.find(region=>region.id==='armenia').owner,'armenia');
 assert.equal(site.legalSovereign,site.id);
 assert.equal(validPlayableCampaign(state),true);
});

test('an AI army rechecks a revoked host passage before reaching its depot',()=>{
 const {state,army,site}=aiEasternScenario();
 tick(state);
 assert.equal(army.move?.to,'armenia');
 const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('armenia'));
 assert.equal(terminateAgreement(state,passage.id,'armenia',{mutual:true}).ok,true);
 for(let month=0;month<14;month++)tick(state);
 assert.equal(army.region,'anatolia');
 assert.equal(site.foothold.stockFood,8);
 assert.equal(state.regions.find(region=>region.id==='armenia').owner,'armenia');
});

test('expert AI saves a real two-depot expedition order and resumes after paid staging',()=>{
 const {state,army,armenia,galatia}=aiDepotNetworkScenario();
 const route=planRoutes(state,army.id,'parthia').routes.find(item=>item.nodes.join(':')==='anatolia:galatia:armenia:parthia');
 assert.equal(route.brief.homeBase,'anatolia');
 assert.equal(route.brief.staging.find(item=>item.theater==='galatia').currentCapacity,null);
 assert.equal(route.brief.staging.find(item=>item.theater==='armenia').currentCapacity,null);
 tick(state);
 assert.deepEqual(army.expedition.nodes,['anatolia','galatia','armenia','parthia']);
 assert.deepEqual(army.expedition.stagingStops,['galatia','armenia']);
 assert.deepEqual(army.expedition.stagingAutoLoad,['galatia','armenia']);
 assert.equal(army.move.to,'galatia');
 for(let month=0;month<16&&army.region!=='parthia';month++)tick(state);
 assert.equal(army.region,'parthia');
 assert.ok((galatia.foothold?.stockFood??galatia.lastFootholdLoss?.stockFood??0)<10,'Galatian stored food was spent, not manufactured');
 assert.equal(armenia.foothold.stockFood,0,'the Armenian stop loaded only its eight stored rations');
 for(const id of ['galatia','armenia'])assert.equal(state.regions.find(region=>region.id===id).owner,id,'the host retains territorial control');
 const saved=upgradeSave(structuredClone(state));
 assert.deepEqual(saved.armies.find(unit=>unit.id===army.id).expedition,army.expedition);
 assert.equal(saved.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id===armenia.id).foothold.stockFood,0);
 assert.equal(validPlayableCampaign(saved),true);
});

test('a paid field reserve replaces only its share of a first-leg depot draw',()=>{
 for(const stock of [4,5]){
  const {state,army}=aiDepotNetworkScenario(5);
  const home=state.regions.find(r=>r.id==='anatolia').localEntities.find(e=>e.id==='generated:anatolia');
  home.access.caesar=state.year*12+state.month+20;
  home.foothold={owner:'caesar',level:1,stockFood:stock,project:null};
  army.provisions=2;army.fieldRations=6000;state.month=4;
  tick(state);
  assert.equal(army.fieldRations,6000);
  if(stock===4){
   assert.ok(!army.expedition);
   assert.equal(home.foothold.stockFood,4);
  }else{
   assert.equal(army.move.to,'galatia');
   assert.deepEqual([army.move.provisionCost,army.move.remaining,army.provisions,home.foothold.stockFood],[12,2,7,0]);
  }
 }
});

test('a funded expedition buys in monthly batches at Galatia and Armenia and retains its road across a reload',()=>{
 let {state}=aiDepotNetworkScenario(5);
 state.factions.caesar.treasury=400;
 const unit=()=>state.armies.find(a=>a.id==='xiii');
 const shelf=id=>state.markets.regions[id].goods.provisions;
 const restore=()=>{
  state=upgradeSave(JSON.parse(JSON.stringify(state)));
  assert.ok(validPlayableCampaign(state));
 };
 for(let m=1;m<=14;m++){
  tick(state);
  const a=unit();
  if(m===3){
   assert.deepEqual([a.region,a.expedition.reason,a.provisions,a.fieldRations],['galatia','staging',18,6000]);
   assert.equal(shelf('galatia').usedForMilitary,1);
   assert.equal(a.campPurchaseMonth,state.year*12+state.month);
   restore();
   const revoked=structuredClone(state);
   const treaty=revoked.agreements.find(t=>t.type==='military_access'&&t.parties.includes('armenia'));
   assert.ok(terminateAgreement(revoked,treaty.id,'armenia',{mutual:true}).ok);
   tick(revoked);
   const held=revoked.armies.find(a=>a.id==='xiii');
   assert.deepEqual([held.expedition.reason,held.fieldRations,held.move?.to],['permission',6000,undefined]);
   const dry=structuredClone(state);
   dry.markets.regions.galatia.goods.provisions.stock=0;
   tick(dry);
   const stranded=dry.armies.find(a=>a.id==='xiii');
   assert.equal(stranded.fieldRations,6000);
   assert.equal(stranded.move.to,'armenia','no indefinite waiting for a seller');
  }
  if(m===4){
   assert.deepEqual([a.move.to,a.move.provisionCost,a.fieldRations],['armenia',36,12000]);
   assert.equal(shelf('galatia').usedForMilitary,2);
  }
  if(m===7){
   assert.deepEqual([a.provisions,a.fieldRations,a.expeditionSupply.status],[0,12000,'partial']);
   restore();
  }
  if(m===10){
   assert.equal(a.region,'armenia');
   assert.equal(a.move.to,'parthia');
   assert.equal(shelf('armenia').usedForMilitary,1);
   assert.equal(a.fieldRations+a.provisionsUsed,18000);
   restore();
  }
 }
 assert.equal(unit().region,'parthia');
 assert.equal(unit().fieldRations+unit().provisionsUsed,18000);
 for(const id of ['galatia','armenia'])assert.equal(state.regions.find(r=>r.id===id).owner,id);
});

test('a closed market, depleted stock or a permit too short for waiting prevents the two-batch stop',()=>{
 const {state}=aiDepotNetworkScenario(5);
 state.factions.caesar.treasury=400;
 tick(state);tick(state);
 for(const reason of ['closed','empty','expiring']){
  const s=structuredClone(state),a=s.armies.find(unit=>unit.id==='xiii');
  if(reason==='empty')s.markets.regions.galatia.goods.provisions.stock=0;
  if(reason==='closed')assert.ok(setBorderPolicy(s,'galatia','commercial','closed').ok);
  if(reason==='expiring'){
   const passage=s.agreements.find(t=>t.type==='military_access'&&t.parties.includes('armenia'));
   passage.expiresAt=s.year*12+s.month+8;
  }
  tick(s);
  assert.equal(a.region,'galatia',reason);
  assert.equal(a.move?.to,'armenia',reason);
  assert.equal(a.campPurchaseMonth,undefined,reason);
  assert.equal(a.fieldRations??0,0,reason);
 }
});

test('AI prepositions finite food to both saved expedition depots before the army arrives',()=>{
 const {state,army,armenia,galatia}=aiDepotNetworkScenario();
 galatia.foothold.stockFood=4;armenia.foothold.stockFood=4;
 assert.equal(chooseAiFootholdShipment(state,'caesar'),null,'ordinary depot reserve is already met without a planned arrival');
 const nodes=['anatolia','galatia','armenia','parthia'];
 assert.equal(startExpedition(state,army.id,nodes,'caesar',{stagingStops:['galatia','armenia'],stagingAutoLoad:['galatia','armenia']}).ok,true);
 const first=chooseAiFootholdShipment(state,'caesar');
 assert.ok([galatia.id,armenia.id].includes(first?.id));
 assert.equal(first.food,4);
 const foodBefore=state.factions.caesar.food,treasuryBefore=state.factions.caesar.treasury;
 assert.equal(stockFoothold(state,first.id,'caesar',first.food).ok,true);
 const second=chooseAiFootholdShipment(state,'caesar');
 assert.equal(second?.id,first.id===galatia.id?armenia.id:galatia.id,'committed cargo satisfies the first depot before dispatching to the other');
 assert.equal(second.food,4);
 assert.equal(stockFoothold(state,second.id,'caesar',second.food).ok,true);
 assert.equal(state.factions.caesar.food,foodBefore-8);
 assert.ok(state.factions.caesar.treasury<treasuryBefore);
 assert.equal(galatia.foothold.stockFood,4,'paid cargo is not already on the shelf');
 assert.equal(armenia.foothold.stockFood,4);
 const restored=upgradeSave(structuredClone(state));
 assert.deepEqual(restored.armies.find(unit=>unit.id===army.id).expedition.stagingAutoLoad,['galatia','armenia']);
 assert.equal(validPlayableCampaign(restored),true);
});

test('expert AI loads only paid home-depot food needed for the first expedition leg',()=>{
 const {state,army,armenia}=aiDepotNetworkScenario(5);
 const home=state.regions.find(region=>region.id==='anatolia').localEntities.find(entity=>entity.id==='generated:anatolia');
 home.access.caesar=state.year*12+state.month+20;
 home.foothold={owner:'caesar',level:1,stockFood:10,project:null};
 army.provisions=2;state.month=4;
 const route=planRoutes(state,army.id,'parthia').routes.find(item=>item.nodes.join(':')==='anatolia:galatia:armenia:parthia');
 assert.ok(route);
 assert.equal(route.brief.homeBase,'anatolia');
 assert.ok(route.brief.marchSupply.legs[0].food>army.provisions);
 const insufficient=upgradeSave(structuredClone(state));
 const weakHome=insufficient.regions.find(region=>region.id==='anatolia').localEntities.find(entity=>entity.id===home.id);
 const weakArmy=insufficient.armies.find(unit=>unit.id===army.id);
 weakHome.foothold.stockFood=route.brief.marchSupply.legs[0].food-army.provisions-1;
 tick(insufficient);
 assert.equal(weakArmy.expedition,undefined,'insufficient paid stock cannot launch an expedition');
 assert.equal(weakHome.foothold.stockFood,route.brief.marchSupply.legs[0].food-army.provisions-1,'an impossible departure does not take a partial load');
 assert.equal(weakArmy.provisions,2);
 const before=home.foothold.stockFood;
 tick(state);
 assert.deepEqual(army.expedition?.nodes,['anatolia','galatia','armenia','parthia']);
 assert.deepEqual(army.expedition.stagingAutoLoad,['galatia','armenia']);
 assert.equal(army.move?.to,'galatia');
 assert.ok(home.foothold.stockFood<before,'departure rations must come from local stock');
 assert.equal(before-home.foothold.stockFood,route.brief.marchSupply.legs[0].food-2,'AI loads the missing first-leg amount, not the whole depot');
 assert.equal(armenia.foothold.stockFood,8,'the later staging depot remains stocked until arrival');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('expert AI pauses its planned route when Galatian passage is revoked in transit',()=>{
 const {state,army,armenia,galatia}=aiDepotNetworkScenario();
 // Fund the host's later counter-offer independently of its domestic projects.
 state.factions.galatia.treasury+=50;
 tick(state);
 assert.equal(army.expedition?.status,'active');
 const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('galatia'));
 assert.equal(terminateAgreement(state,passage.id,'galatia',{mutual:true}).ok,true);
 for(let month=0;month<6;month++)tick(state);
 assert.equal(army.region,'anatolia');
 assert.equal(army.expedition.status,'paused');
 assert.equal(army.expedition.reason,'permission');
 assert.equal(galatia.foothold.stockFood,10);
 assert.equal(armenia.foothold.stockFood,8);
 assert.equal(state.regions.find(region=>region.id==='galatia').owner,'galatia');
 const restored=proposeAgreement(state,'galatia','caesar','military_access',{priorConsent:true,access:{permittedParty:'caesar',permittedTerritories:['galatia']}});
 assert.equal(restored.ok,true,JSON.stringify(restored));
 tick(state);
 assert.equal(army.expedition.status,'active','restored passage lets the AI resume the saved expedition');
 assert.equal(army.move?.to,'galatia');
 assert.equal(state.regions.find(region=>region.id==='galatia').owner,'galatia');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('AI waits through a severed eastern supply connection and resumes when its home corridor is repaired',()=>{
 const {state,army,galatia}=aiDepotNetworkScenario();
 const home=state.regions.find(region=>region.id==='anatolia');
 army.region='galatia';army.move=null;army.provisions=10;
 galatia.foothold.stockFood=0;
 state.markets.regions.galatia.goods.provisions.stock=0;
 army.expedition={destination:'parthia',nodes:['anatolia','galatia','armenia','parthia'],nextIndex:2,
  stagingStops:['armenia'],stagingAutoLoad:['armenia'],status:'paused',reason:'supply',started:{year:state.year,month:state.month}};
 home.administrativeStatus='occupied';
 tick(state);
 assert.equal(army.expeditionSupply.status,'cut_off');
 assert.equal(army.expedition.status,'paused');
 assert.equal(army.expedition.reason,'supply');
 assert.equal(army.move,null,'no reliable relief destination exists while the corridor is cut');
 home.administrativeStatus='integrated';
 tick(state);
 assert.notEqual(army.expeditionSupply.status,'cut_off');
 assert.equal(army.expedition.status,'active');
 assert.equal(army.move?.to,'armenia');
 assert.equal(galatia.foothold.stockFood,0,'restored connection does not create depot food');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('a cut-off AI expedition abandons its order for a legal supply retreat',()=>{
 const {state,army,galatia}=aiDepotNetworkScenario();
 army.region='galatia';army.move=null;galatia.foothold.stockFood=0;
 state.markets.regions.galatia.goods.provisions.stock=0;
 army.expedition={destination:'parthia',nodes:['anatolia','galatia','armenia','parthia'],nextIndex:2,status:'paused',reason:'supply',started:{year:state.year,month:state.month}};
 const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('galatia'));
 assert.equal(terminateAgreement(state,passage.id,'galatia',{mutual:true}).ok,true);
 tick(state);
 assert.equal(army.expeditionSupply.status,'cut_off');
 assert.equal(army.expedition.status,'cancelled');
 assert.equal(army.expedition.reason,'ai_replanned');
 assert.equal(army.move.to,'anatolia');
 assert.equal(state.regions.find(region=>region.id==='galatia').owner,'galatia');
});

test('ordinary AI does not issue an expert expedition order or invent depot stock',()=>{
 const {state,army,galatia}=aiDepotNetworkScenario();
 state.difficulty='standard';galatia.foothold.stockFood=0;
 tick(state);
 assert.equal(army.expedition,undefined);
 assert.equal(galatia.foothold.stockFood,0);
});
