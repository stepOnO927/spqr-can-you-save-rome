import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, tick, upgradeSave, forecastEconomy, frontierReserve, defendReportedFronts,
  issueMilitaryOrder, estimatedStrength} from '../engine.js?v=world-main-merge-1';
import {advanceBattlePlans, aiBattlePlans, assignRole, approvePlan, createPlan,
  exposedFronts, planById, planControlled} from '../battle-plans.js?v=world-main-merge-1';
import {aiInnovation} from '../inventions.js?v=world-main-merge-1';
import {chooseFocus} from '../national-focus.js?v=world-main-merge-1';
import {localEntity} from '../local-polities.js';
import {villageFoodQuote} from '../local-villages.js';
import {configureStartingDifficulty} from '../difficulty.js';

function opening(){
  const s=newGame('caesar');
  configureStartingDifficulty(s,'expert',false,{localSeed:2654455336});
  return s;
}
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const unit=(s,id)=>s.armies.find(a=>a.id===id);
const fronts=s=>exposedFronts(s,'caesar').map(({place,guards,risk})=>[place.id,guards.map(a=>a.id),risk]);

test('only delivered, recent threats from a current enemy justify holding the front',()=>{
  const s=opening(),before=fronts(s);
  assert.deepEqual(before,[['narbo',['viii'],9000],['cisalpine',['xiii'],7000]]);
  for(const a of s.armies.filter(a=>a.owner==='senate'))Object.assign(a,{men:1,region:'roma',order:{kind:'move',target:'gaul'}});
  assert.deepEqual(fronts(s),before);
  const reports=s.knowledge.caesar.senate.sightings;
  Object.assign(reports.spain,{receivedYear:s.year,receivedMonth:s.month+1});
  Object.assign(reports.italy,{observationYear:s.year-1,observationMonth:s.month});
  assert.deepEqual(fronts(s),[]);
  s.month++;
  assert.deepEqual(fronts(s),[before[0]]);
  s.month+=3;
  assert.deepEqual(fronts(s),[]);
  s.month=2;s.wars=[];
  assert.deepEqual(fronts(s),[]);
});

test('a defensive court protects two fronts, pays one reinforcement and leaves commitments intact',()=>{
  const s=opening(),f=s.factions.caesar,before={...f};
  const watch=defendReportedFronts(s,'caesar');
  assert.deepEqual([...watch],['viii','xiii']);
  assert.equal(unit(s,'viii').men,6400);
  assert.equal(unit(s,'xiii').men,7200);
  assert.deepEqual([before.treasury-f.treasury,before.food-f.food,before.manpower-f.manpower],[10,3,1000]);
  assert.equal(aiBattlePlans(s,'caesar',{estimatedStrength,exclude:watch}),null);
  const saved=reload(s);
  assert.equal(unit(saved,'viii').order.kind,'defend');
  assert.equal(unit(saved,'viii').men,6400);
  assert.equal(saved.factions.caesar.treasury,f.treasury);
  assert.equal(issueMilitaryOrder(saved,'viii','reinforce').reason,'monthly_limit');
});

test('an Italian field command can advance even when the general court recommends defense',()=>{
  const ai=opening();
  tick(ai,{autoplayPlayer:true});
  assert.equal(ai.world.strategicPlans.caesar.goal,'defend');
  assert.equal(ai.front.operations.caesar.posture,'rush');
  assert.equal(unit(ai,'xiii').move.to,'italiaN');
  assert.equal(unit(ai,'xiii').region,'cisalpine');
  assert.equal(unit(reload(ai),'xiii').move.to,'italiaN');
});

test('a real monthly AI turn honors the strategic defense while human armies remain under player control',()=>{
  const ai=opening(),human=opening();
  for(const s of [ai,human])s.doctrines={caesar:'guard'};
  tick(ai,{autoplayPlayer:true});tick(human);
  assert.equal(ai.world.strategicPlans.caesar.goal,'defend');
  for(const id of ['xiii','viii']){
    assert.equal(unit(ai,id).order.kind,'defend');
    assert.equal(planControlled(ai,id),false);
    assert.ok(!unit(human,id).order&&!unit(human,id).lastReinforcedAt);
  }
  assert.equal(unit(ai,'viii').men,6400);
});

test('supply limits, low cash, existing expeditions, retirement and spare forces constrain the response',()=>{
  for(const change of [s=>s.factions.caesar.treasury=15,s=>s.regions.find(r=>r.id==='narbo').supply=6]){
    const s=opening();change(s);
    const before=s.factions.caesar.treasury;
    defendReportedFronts(s,'caesar');
    assert.equal(unit(s,'viii').men,5400);
    assert.equal(s.factions.caesar.treasury,before);
  }
  const s=opening();
  unit(s,'xiii').expedition={status:'paused'};
  unit(s,'viii').expeditionSupply={status:'cut_off'};
  assert.deepEqual(fronts(s),[]);
  delete unit(s,'xiii').expedition;
  unit(s,'xiii').morale=30;
  assert.deepEqual(fronts(s),[]);
  unit(s,'xiii').morale=70;
  s.armies.push({...unit(s,'xiii'),id:'spare',men:2000});
  assert.deepEqual(fronts(s),[['cisalpine',['xiii'],7000]]);
});

test('a threatened guard buys actual local surplus and respects village needs, control and identification',()=>{
  for(const blocked of ['none','reserve','unknown','foreign']){
    const s=opening(),f=s.factions.caesar,site=localEntity(s,'ravenna-farms'),v=site.village;
    f.food=5;v.storedFood=blocked==='reserve'?1:30;
    if(blocked==='unknown')s.localDiscovery.caesar[site.id].level=1;
    if(blocked==='foreign')site.controller='senate';
    const quote=villageFoodQuote(s,site.id,'caesar');
    const before=[v.storedFood,f.food,f.treasury,f.manpower];
    defendReportedFronts(s,'caesar');
    if(blocked==='none'){
      assert.ok(quote.ok&&quote.food>0);
      assert.deepEqual([before[0]-v.storedFood,f.food-5,before[2]-f.treasury],[quote.food,quote.food,quote.treasury]);
      assert.equal(localEntity(reload(s),site.id).village.storedFood,v.storedFood);
    }else assert.deepEqual([v.storedFood,f.food,f.treasury,f.manpower],before);
  }
});

test('a garrison anticipates combat penalties but protects two months of wages on preventive purchases',()=>{
  for(const available of [true,false]){
    const s=opening(),f=s.factions.caesar,site=localEntity(s,'ravenna-farms');
    site.village.storedFood=30;
    const budget=forecastEconomy(s,'caesar');
    assert.ok(budget.food<0&&budget.treasury<0);
    f.food=19-3*budget.food;
    const quote=villageFoodQuote(s,site.id,'caesar');
    f.treasury=quote.treasury-2*budget.treasury-(available?0:1);
    const before={...f};
    defendReportedFronts(s,'caesar');
    assert.equal(f.food,before.food+(available?quote.food:0));
    assert.equal(f.treasury,before.treasury-(available?quote.treasury:0));
    assert.equal(f.manpower,before.manpower);
  }
});

test('deficit forecast protects a levy and three months of upkeep from optional spending',()=>{
  const s=opening(),f=s.factions.caesar;
  s.world.strategicPlans={caesar:{goal:'defend'}};
  const reserve=frontierReserve(s,'caesar');
  assert.ok(reserve>24);
  assert.equal(reserve,24-3*forecastEconomy(s,'caesar').treasury);
  f.treasury=40;
  aiInnovation(s,'caesar',40);
  chooseFocus(s,'caesar',{reserve:40});
  assert.equal(f.treasury,40);
  s.wars=[];assert.equal(frontierReserve(s,'caesar'),0);
});

function prepared(ai){
  const s=opening();
  const plan=createPlan(s,'caesar',{mode:'automatic',condition:{kind:'prepared'},ai}).plan;
  assert.ok(assignRole(s,'caesar',plan.id,{armyId:'xiii',role:'offensive',path:['italiaN']}).ok);
  assert.ok(approvePlan(s,'caesar',plan.id).ok);
  assert.ok(!fronts(s).some(([id])=>id==='cisalpine'));
  s.factions.caesar.treasury=0;
  return {s,id:plan.id};
}
function advance(s){
  s.month++;
  advanceBattlePlans(s,{autoplayPlayer:true,issueOrder:issueMilitaryOrder,estimatedStrength});
}

test('three missed payments release an AI force after reload but preserve human and joint plans',()=>{
  for(const kind of ['ai','human','joint']){
    let {s,id}=prepared(kind!=='human');
    if(kind==='joint')planById(s,id).coordination={state:'waiting_reply'};
    advance(s);advance(s);
    assert.ok(planControlled(s,'xiii'));
    if(kind==='ai')s=reload(s);
    advance(s);
    if(kind==='ai'){
      assert.equal(planById(s,id).cancelReason,'unfunded_preparation');
      assert.ok(!planControlled(s,'xiii'));
      assert.equal(aiBattlePlans(s,'caesar',{estimatedStrength}),null);
    }else assert.equal(planById(s,id).status,'preparing');
  }
});

test('a funded month interrupts the stall without refunding or erasing earlier preparation',()=>{
  const {s,id}=prepared(true);
  advance(s);s.factions.caesar.treasury=3;advance(s);
  assert.equal(s.factions.caesar.treasury,0);
  advance(s);advance(s);
  const p=planById(s,id);
  assert.equal(p.status,'preparing');
  assert.equal(p.preparation.progress,1);
  assert.deepEqual(p.preparation.spent,{treasury:3,food:1});
});
