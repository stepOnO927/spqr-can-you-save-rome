import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,aiTurn,nationalBudget,upgradeSave,collectWarContributions,warContributionPlan,collectEmergencyProvisions,emergencyProvisionsPlan} from '../engine.js';
function fixture(steps,men=4500,cash=40){
 const s=newGrandGame('parthia');
 const unit=s.armies.find(a=>a.id==='xiii');
 unit.men=men;
 s.militaryAlerts=[{owner:'caesar',regionId:unit.region,year:s.year,month:s.month}];
 s.factions.caesar.treasury=cash;
 const fleet=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
 if(steps!==null){
  fleet.port=null;
  const route=['adriatic','ionian','sicilian','african','western'].slice(-steps-1);
  fleet.zone=route.shift();
  fleet.order={kind:'return',target:'narbo',targetPort:'narbo',path:route};
 }
 return s;
}
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
test('alert reinforcements leave the returning squadron paid through docking',()=>{
 for(const [steps,men,cash,approve] of [
  [null,4500,40,true],[0,4500,40,true],[1,4500,40,false],
  [4,4500,93,false],[4,4500,94,true],[4,2999,40,true]
 ]){
  const s=reload(fixture(steps,men,cash));
  if(men===4500)assert.equal(nationalBudget({...s,armies:[...s.armies,{owner:'caesar',men:3000}]},'caesar').projectedNet,-14);
  aiTurn(s,'caesar');
  assert.equal(s.armies.find(a=>a.id==='xiii').reconPending?.kind==='reinforce',approve,JSON.stringify({steps,men,cash}));
 }
});

test('a squadron already in port waters does not veto immediate relief',()=>{
 const s=fixture(0);
 s.armies.find(a=>a.id==='viii').men=12000;
 assert.ok(nationalBudget(s,'caesar').projectedNet < -16);
 aiTurn(s,'caesar');
 assert.equal(s.armies.find(a=>a.id==='xiii').reconPending?.kind,'reinforce');
});

test('an existing levy counts toward payroll before a second alert is funded',()=>{
 const s=fixture(4,4500,94);
 s.armies.find(a=>a.id==='viii').reconPending={kind:'reinforce',remaining:1,regionId:'narbo'};
 aiTurn(s,'caesar');
 assert.notEqual(s.armies.find(a=>a.id==='xiii').reconPending?.kind,'reinforce');
});

test('contributions and requisitions retain their full annual cooldown across the calendar boundary',()=>{
 const s=newGrandGame('caesar');
 s.year=-1;s.month=12;
 assert.ok(collectWarContributions(s,'caesar').ok);
 assert.ok(collectEmergencyProvisions(s,'caesar').ok);
 for(const month of [1,11,12]){
  const copy=reload(s);
  copy.year=1;copy.month=month;
  for(const plan of [warContributionPlan,emergencyProvisionsPlan]){
   const result=plan(copy,'caesar');
   if(month<12)assert.deepEqual(result,{ok:false,reason:'cooldown',remaining:12-month});
   else assert.ok(result.ok,JSON.stringify(result));
  }
 }
});

test('a routine August muster leaves three months of pay for the standing force',()=>{
 const initial=newGrandGame('parthia');
 initial.seed=29;
 for(let i=0;i<6;i++)tick(initial);
 for(const [cash,approve] of [[51,false],[59,false],[60,true]]){
  const s=reload(initial);
  s.factions.caesar.treasury=cash;
  tick(s);
  const unit=s.armies.find(a=>a.id==='xiii');
  assert.equal(unit.men,3390);
  assert.equal(unit.reconPending?.kind==='reinforce',approve);
  assert.equal(unit.region,'cisalpine');
  if(approve)assert.equal(s.factions.caesar.treasury,12);
  tick(s);
  assert.equal(unit.men,approve?6390:3390);
 }
});
