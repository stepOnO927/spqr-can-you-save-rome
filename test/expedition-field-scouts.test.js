import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,recoverExpedition,tick} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js';
import {planRoutes} from '../route-planner.js';
import {routeDiplomacy,routeScoutQuote,investigateRouteStop} from '../route-diplomacy.js';
import {advanceControlScouts,reportedControl,requestControlReport,validControlScoutRoutes} from '../control-intelligence.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';

const actor='senate',id='italy',camp='hanHexi',stop='shanshanOasis';
const unit=s=>s.armies.find(a=>a.id===id);
const report=s=>reportedControl(s,actor,stop);
const offer=s=>routeScoutQuote(s,stop,id);
const council=s=>routeDiplomacy(s,id,planRoutes(s,id,'qiemo').recommended);
const send=s=>investigateRouteStop(s,council(s),stop,offer(s));
function campaign(){
 const s=configureStartingDifficulty(newGame(actor,{eurasia:true,seed:230}),'expert',false,{localSeed:230});
 s.world.intelSeed=1000;
 Object.assign(unit(s),{region:camp,men:1900,provisions:1,
  expedition:{nodes:['hanGuanzhong',camp],destination:camp,nextIndex:1,status:'completed',
   started:{year:-50,month:6},finished:{year:-50,month:10}},
  expeditionSupply:{status:'cut_off',strainMonths:4}});
 s.controlKnowledge.senate[stop].year-=2;
 return s;
}
function advance(s,n){
 for(let i=0;i<n;i++){s.month++;advanceControlScouts(s)}
}
function restore(s){
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.ok(validPlayableCampaign(loaded));
 return loaded;
}

test('a camp traveler returns a private dated sighting on the real Hexi road, with no march or treaty',()=>{
 let s=campaign();
 const ordinary=routeScoutQuote(s,stop),field=offer(s),before=s.factions.senate.treasury;
 assert.deepEqual([ordinary.origin,ordinary.cost,ordinary.months],['syria',41,40]);
 assert.deepEqual([field.origin,field.cost,field.months],[camp,7,6]);
 const prior=structuredClone(report(s)),other=structuredClone(reportedControl(s,'caesar',stop));
 s.regions.find(r=>r.id===stop).owner='han';
 assert.deepEqual(offer(s),field);
 assert.ok(send(s).ok);
 assert.equal(s.factions.senate.treasury,before-7);
 assert.equal(requestControlReport(s,stop).reason,'pending');
 assert.equal(routeScoutQuote(s,stop).reason,'scouting');
 assert.deepEqual(s.controlScouts[0].route,[camp,stop]);
 for(let i=1;i<=6;i++){
  advance(s,1);
  s=restore(s);
  if(i<6)assert.deepEqual(report(s),prior);
  assert.deepEqual(reportedControl(s,'caesar',stop),other);
  assert.ok(!unit(s).move);
 }
 assert.equal(s.controlScouts[0].status,'complete');
 assert.deepEqual(report(s),{owner:'han',month:3,year:-49,source:'travelers'});
 assert.equal(s.factions.senate.treasury,before-7);
 assert.ok(!s.world.agreementLetters?.length);
});

test('a departed column or a closed commercial crossing loses the message and the fee',()=>{
 for(const reason of ['outbound','return','departed','changed command']){
  let s=campaign();
  const before=s.factions.senate.treasury,prior=structuredClone(report(s));
  assert.ok(send(s).ok);
  if(reason==='outbound')s.borderPolicies.shanshan.commercial='closed';
  advance(s,2);
  s=restore(s);
  if(reason==='return')s.borderPolicies.han.commercial='closed';
  if(reason==='departed')unit(s).region='hanGuanzhong';
  if(reason==='changed command')unit(s).owner='han';
  advance(s,4);
  const trip=s.controlScouts[0];
  assert.equal(trip.status,'no_reply',reason);
  assert.equal(trip.sealed,undefined);
  assert.equal(s.factions.senate.treasury,before-7);
  assert.deepEqual(report(s),prior);
  assert.ok(validControlScoutRoutes(s));
 }
});

test('camp quotes reject stale price, borrowed troops, second steps and interrupted orders',()=>{
 const s=campaign(),budget=s.factions.senate.treasury,q=council(s),estimate=offer(s);
 assert.equal(routeScoutQuote(s,'qiemo',id).ok,false);
 assert.equal(investigateRouteStop(s,q,'qiemo',estimate).reason,'changed');
 for(const bad of [{cost:1},{months:1},{route:['syria',stop]},{fieldArmyId:'xiii'}])
  assert.equal(investigateRouteStop(s,q,stop,{...estimate,...bad}).reason,'changed');
 for(const field of ['move','reorg','siege']){
  unit(s)[field]={};
  assert.equal(investigateRouteStop(s,q,stop,estimate).ok,false);
  unit(s)[field]=null;
 }
 s.borderPolicies.han.commercial='closed';
 assert.equal(offer(s).reason,'route');
 s.borderPolicies.han.commercial='open';
 assert.equal(s.factions.senate.treasury,budget);
 s.factions.senate.treasury=6;
 assert.equal(offer(s).reason,'treasury');
 assert.equal(requestControlReport(s,stop,actor,{fieldArmyId:id}).reason,'treasury');
 assert.equal(s.factions.senate.treasury,6);
 assert.ok(!s.controlScouts?.length);
});

test('Pamir camp travelers need a snow-free outward and return crossing',()=>{
 const s=campaign();
 unit(s).region='puli';
 const quote=()=>routeScoutQuote(s,'bactra',id);
 assert.equal(quote().reason,'snow');
 s.month=8;
 assert.equal(quote().reason,'snow');
 s.month=4;
 assert.ok(quote().ok);
 assert.deepEqual(quote().route,['puli','bactra']);
});

test('a field marker cannot be grafted onto a long caravan or a legacy save',()=>{
 const s=campaign();assert.ok(requestControlReport(s,stop).ok);
 const op=s.controlScouts[0];
 assert.ok(validPlayableCampaign(s));
 op.fieldArmyId=id;
 assert.equal(validPlayableCampaign(s),false);
 delete op.route;
 assert.equal(validControlScoutRoutes(s),false);
 delete op.fieldArmyId;
 assert.ok(validControlScoutRoutes(s));
});

test('prolonged isolation starts field reconnaissance before a full-size army becomes a remnant',()=>{
 const s=campaign(),a=unit(s);
 a.expeditionSupply.strainMonths=3;
 assert.equal(recoverExpedition(s,a),false);
 a.expeditionSupply.strainMonths=4;
 const before=s.factions.senate.treasury;
 assert.ok(recoverExpedition(s,a));
 assert.equal(s.controlScouts[0].fieldArmyId,id);
 assert.equal(s.factions.senate.treasury,before-7);
 assert.equal(a.provisions,1);
 assert.equal(recoverExpedition(s,a),false);
 assert.ok(!a.move);
 for(const autoplayPlayer of [false,true]){
  const fresh=campaign();
  tick(fresh,{autoplayPlayer});
  assert.equal(fresh.controlScouts?.some(x=>x.fieldArmyId===id)??false,autoplayPlayer);
 }
});

test('a field army that fell back to a prior stop can continue its return from there',()=>{
 const s=campaign(),a=unit(s);
 a.expedition.nodes=[camp,'hanGuanzhong'];
 a.expedition.destination='hanGuanzhong';
 assert.ok(recoverExpedition(s,a));
 assert.equal(s.controlScouts[0].origin,camp);
});

test('a large isolated force does not override an order, inbound supplies or an unrelated past expedition',()=>{
 for(const change of [{order:{kind:'hold',target:camp}},{landSupplyCargo:{shipments:[{}]}},
  {seaSupplyCargo:{shipments:[{}]}},{region:'hanHenan'}]){
  const s=campaign();
  Object.assign(unit(s),change);
  assert.equal(recoverExpedition(s,unit(s)),false);
  assert.ok(!s.controlScouts?.length);
 }
});
