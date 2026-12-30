import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,previewMarch,tick,army,region,upgradeSave} from '../engine.js';
import {fleet,portZone,advanceNaval} from '../naval.js';
import {easternRelay as setup} from '../tools/relay-journey.mjs';
const ship=s=>fleet(s,'senate-adriatic');
test('an AI convoy collects a disconnected field army, relays it and evacuates a repulsed landing after reload',()=>{
 let s=setup();
 const legs=new Set();
 let returned=false;
 for(let m=1;m<=13;m++){
  tick(s);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const f=ship(s),a=army(s,'italy');
  if(m===1)assert.equal(f.order.targetPort,'italiaS');
  if(a.move?.sea){
   assert.equal(a.move.transportFleetId,f.id);
   assert.equal(f.order.armyId,a.id);
   if(a.move.returning)returned=true;
   else legs.add(a.move.to);
  }
 }
 assert.deepEqual([...legs],['t082','t087']);
 assert.ok(returned);
 assert.equal(army(s,'italy').move,null);
 assert.equal(ship(s).port,'t082');
 assert.equal(army(s,'italy').region,ship(s).port);
});

test('a distant pickup requires an available field army, a funded route and no credible naval overmatch',()=>{
 for(const [name,change] of [
  ['war ended',s=>s.wars=[]],
  ['crew',s=>ship(s).sailors=1],
  ['garrison',s=>army(s,'italy').aiGarrisonRegion='italiaS'],
  ['land front',s=>region(s,'roma').owner='egypt'],
  ['second leg not funded',s=>s.factions.senate.treasury=35],
  ['reported enemy',s=>s.naval.intel.senate={enemy:{owner:'egypt',zone:'adriatic',year:s.year,month:s.month,source:'recon',range:[7,11],confidence:'high'}}],
  ['another convoy en route',s=>s.naval.fleets.push({...structuredClone(ship(s)),id:'relief',order:{kind:'return',targetPort:'italiaS',target:'italiaS',path:['ionian','adriatic']},port:null})]
 ]){
  const s=setup();change(s);
  advanceNaval(s);
  assert.notEqual(ship(s).order?.targetPort,'italiaS',name);
 }
});

test('a local transport without enough sailors does not prevent dispatch of a seaworthy relief ship',()=>{
 const s=setup();
 s.naval.fleets.push({...structuredClone(ship(s)),id:'stranded',port:'italiaS',zone:'adriatic',sailors:1});
 advanceNaval(s);
 assert.equal(ship(s).order?.targetPort,'italiaS');
});

test('a short Gallic land approach does not pull the Adriatic patrol across four zones, but a local convoy can stage',()=>{
 for(const distant of [true,false]){
  const s=newGrandGame('parthia'),f=ship(s);
  Object.assign(army(s,'spain'),{region:'t060',men:5200});
  if(!distant){
   region(s,'narbo').owner='senate';
   Object.assign(f,{port:'narbo',zone:'western'});
  }
  advanceNaval(s);
  if(distant)assert.equal(f.order?.kind,'patrol');
  else assert.equal(f.order?.targetPort,'t060');
 }
});
test('the patrol left on station can fight the displaced reserve before it sails for Massilia',()=>{
 const s=newGrandGame('parthia');s.seed=2027;
 for(let i=0;i<7;i++)tick(s);
 const f=fleet(s,'caesar-adriatic');
 const contact=s.naval.reports.find(r=>r.kind==='battle'&&r.participants.includes(f.id)&&r.participants.includes(ship(s).id));
 assert.ok(contact);
 assert.equal(contact.zone,'adriatic');
 assert.equal(f.hull,92-contact.damage[f.id]);
 assert.ok(contact.damage[f.id]>0);
 assert.equal(f.order.kind,'return');
 assert.equal(f.order.targetPort,'t044');
});

function shortConvoy(){
 const s=setup(),f=ship(s);
 f.port='italiaS';f.zone='adriatic';f.ships.transport=1;f.sailors-=70;
 return s;
}
test('a relay can pay for its missing hull and sail both friendly legs after repeated reloads',()=>{
 let s=shortConvoy();
 const legs=new Set();
 for(let i=0;i<11;i++){
  tick(s);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const f=ship(s),a=army(s,'italy');
  if(i<3){
   const q=s.naval.queues.find(x=>x.port==='italiaS');
   assert.equal(q.type,'transport');
   assert.equal(q.aiFleetId,f.id);
   assert.equal(f.ships.transport,1);
   assert.equal(a.move,null);
  }
  if(a.move?.sea){
   assert.equal(a.move.transportFleetId,f.id);
   assert.equal(f.ships.transport,2);
   legs.add(a.move.to);
  }
 }
 assert.deepEqual([...legs],['t082','t087']);
 assert.equal(army(s,'italy').region,'t087');
});
test('a relay does not order a hull for a garrison, a land front, peace or an unsafe passage',()=>{
 for(const change of [
  s=>army(s,'italy').aiGarrisonRegion='italiaS',
  s=>region(s,'roma').owner='egypt',
  s=>s.wars=[],
  s=>s.naval.intel.senate={enemy:{owner:'egypt',zone:'adriatic',year:s.year,month:s.month,source:'recon',range:[7,11],confidence:'high'}}
 ]){
  const s=shortConvoy();change(s);advanceNaval(s);
  assert.ok(!s.naval.queues.some(q=>q.owner==='senate'&&q.type==='transport'));
 }
});
test('delivery follows the assigned squadron at a shared shipyard and falls back locally if it leaves',()=>{
 for(const departed of [false,true]){
  const s=shortConvoy(),f=ship(s);
  advanceNaval(s);
  const q=s.naval.queues.find(q=>q.aiFleetId===f.id);
  assert.equal(q.type,'transport');
  while(q.remaining>1){s.month++;advanceNaval(s)}
  const visitor={...structuredClone(f),id:'visitor',ships:{light:1},order:null};
  s.naval.fleets.unshift(visitor);
  if(departed){f.port='sicilia';f.zone='ionian'}
  s.month++;advanceNaval(s);
  assert.equal(f.ships.transport,departed?1:2);
  assert.equal(visitor.ships.transport||0,departed?1:0);
 }
});

function lowStores(){
 const s=setup(),f=ship(s);
 f.port='anatolia';f.zone='aegean';f.supply=12;
 return s;
}
test('an empty pickup loads stores for the sailing and docking phases plus usable lift at arrival',()=>{
 let s=lowStores();
 for(const [i,stores] of [37,62,54,46,38].entries()){
  advanceNaval(s);
  s.month++;
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const f=ship(s);
  assert.equal(f.supply,stores);
  if(i===0)assert.equal(f.port,'anatolia');
  else if(i===4)assert.equal(f.port,'italiaS');
  else{
   assert.equal(f.order.aiPickup,true);
   assert.equal(f.order.targetPort,'italiaS');
  }
 }
});
test('only an empty AI pickup diverts when the waiting army leaves after a reload',()=>{
 for(const ordinary of [false,true]){
  let s=lowStores();
  advanceNaval(s);s.month++;advanceNaval(s);s.month++;
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const f=ship(s);
  assert.ok(f.order.aiPickup);
  if(ordinary)delete f.order.aiPickup;
  army(s,'italy').region='roma';
  advanceNaval(s);
  assert.equal(f.zone,ordinary?'ionian':'aegean');
  assert.equal(f.order?.targetPort==='italiaS',ordinary);
 }
});
test('a relief fleet with Iader below the coastal muster threshold does not exhaust stores chasing a levy that moved inland',()=>{
 // Seed 29 with initial Iader loyalty 58, saved after month 24 on 73e7d0fd.
 let s=upgradeSave(JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/iader-73e7d0fd.json.gz',import.meta.url)))));
 for(let i=25;i<=30;i++){
  tick(s);
  if(i===26)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const f=ship(s);
  if(i===25){assert.equal(f.port,'anatolia');assert.equal(f.supply,37)}
  if(i===26){assert.equal(f.order.targetPort,'t010');assert.ok(f.order.aiPickup)}
  if(i>=28){
   assert.notEqual(army(s,'levy4').region,'t010');
   assert.notEqual(f.order?.targetPort,'t010');
   assert.ok(f.supply>0);
  }
 }
});

test('a solvent relief mission can refit below the patrol threshold and sail after reload',()=>{
 let s=setup();
 ship(s).reserve=true;
 s.factions.senate.treasury=68;
 advanceNaval(s);
 assert.equal(ship(s).mobilizing,2);
 assert.equal(ship(s).reserve,true);
 const legs=new Set();
 for(let m=1;m<=14;m++){
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  tick(s);
  const f=ship(s),a=army(s,'italy');
  if(m===1)assert.equal(f.mobilizing,1);
  if(m===2)assert.equal(f.order?.targetPort,'italiaS');
  if(a.move?.sea&&!a.move.returning){
   assert.equal(a.move.transportFleetId,f.id);
   legs.add(a.move.to);
  }
 }
 assert.deepEqual([...legs],['t082','t087']);
 assert.equal(ship(s).port,'t082');
 assert.equal(army(s,'italy').region,'t082');
});

test('early refits reserve the fare for both legs and require a safe field mission',()=>{
 for(const [name,change] of [
  ['second leg after refit',s=>s.factions.senate.treasury=46],
  ['peace',s=>s.wars=[]],
  ['garrison',s=>army(s,'italy').aiGarrisonRegion='italiaS'],
  ['crew',s=>ship(s).sailors=1],
  ['overmatch',s=>s.naval.intel.senate={enemy:{owner:'egypt',zone:'adriatic',year:s.year,month:s.month,source:'recon',range:[7,11],confidence:'high'}}],
  ['available transport',s=>s.naval.fleets.push({...structuredClone(ship(s)),id:'relief',port:'italiaS',zone:'adriatic',reserve:false})],
  ['active upkeep',s=>{ship(s).ships.light=40;ship(s).sailors=10000}],
 ]){
  const s=setup();
  s.factions.senate.treasury=68;
  ship(s).reserve=true;
  change(s);
  advanceNaval(s);
  assert.ok(!ship(s).mobilizing,name);
 }
});

test('two crossings require both fares up front but only the first is charged at departure',()=>{
 for(const cash of [8,15,16]){
  let s=setup();
  const f=ship(s);
  f.port='italiaS';f.zone=portZone(f.port);
  s.factions.senate.treasury=cash;
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(previewMarch(s,'italy','t087').transportCost,16);
  aiTurn(s,'senate');
  const unit=army(s,'italy');
  if(cash<16){
   assert.ok(!unit.move);
   assert.ok(!ship(s).order?.armyId);
   assert.equal(s.factions.senate.treasury,cash);
  }else{
   assert.equal(unit.move.to,'t082');
   assert.equal(unit.move.transportFleetId,ship(s).id);
   assert.equal(ship(s).order.armyId,unit.id);
   assert.equal(s.factions.senate.treasury,8);
  }
 }
});

test('Caesar can land VIII from Massilia and avoids sailing into a reported superior force',()=>{
 for(const danger of [null,'western','ligurian']){
  let s=newGrandGame('parthia');s.seed=402;
  const f=fleet(s,'caesar-adriatic');
  // Controlled redeployment only. Keep the starting ships, troops and money.
  army(s,'viii').region=f.port='t044';f.zone=portZone(f.port);
  if(danger)s.naval.intel.caesar={enemy:{owner:'senate',zone:danger,year:s.year,month:s.month,source:'recon',range:[13,17],confidence:'high'}};
  tick(s);
  const order=army(s,'viii').move;
  if(danger==='ligurian'){
   assert.ok(order&&!order.sea,'the departure zone is threatened');
   assert.ok(!f.order?.armyId);
   continue;
  }
  assert.equal(order.transportFleetId,f.id);
  assert.equal(f.order.armyId,'viii');
  assert.equal(order.to,danger?'t010':'t060');
  if(!danger){
   for(let m=0;m<2;m++){
    s=upgradeSave(JSON.parse(JSON.stringify(s)));
    tick(s);
   }
   assert.equal(army(s,'viii').region,'t060');
   assert.equal(region(s,'t060').owner,'caesar');
   assert.ok(!fleet(s,f.id).order?.armyId);
  }
 }
});
