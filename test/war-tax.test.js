import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,tick,upgradeSave,nationalBudget,setTax,collectWarContributions} from '../engine.js';

function crisis(){
 const s=newGrandGame('parthia');
 assert.ok(collectWarContributions(s,'caesar').ok);
 s.factions.caesar.treasury=-1;
 return s;
}
const review=s=>aiTurn(s,'caesar');
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));

test('temporary war tax increases actual receipts at the cost of civic support',()=>{
 const s=crisis();
 review(s);
 assert.equal(s.factions.caesar.tax,'high');
 const high=reload(s),normal=reload(s);
 setTax(normal,'caesar','normal');
 assert.ok(nationalBudget(high,'caesar').tax>nationalBudget(normal,'caesar').tax);
 const town=state=>state.regions.find(r=>r.owner==='caesar'&&r.id==='cisalpine');
 for(const state of [high,normal]){
  Object.assign(town(state),{loyalty:60,civicSatisfaction:60});
  tick(state);
 }
 assert.ok(high.factions.caesar.treasury>normal.factions.caesar.treasury);
 assert.equal(town(high).loyalty,town(normal).loyalty-2);
 assert.equal(town(high).civicSatisfaction,town(normal).civicSatisfaction-2);
});

test('three settlements at most, with no repeat inside a year after reload',()=>{
 let s=crisis();
 review(s);
 for(let i=1;i<=4;i++){
  s=reload(s);
  tick(s);
  assert.equal(s.factions.caesar.tax,i<3?'high':'normal');
 }
});

test('no automatic surcharge for an unsupported, funded or player court',()=>{
 for(const change of [
  s=>s.player='caesar',s=>s.wars=[],s=>s.factions.caesar.treasury=1,
  s=>s.factions.caesar.food=11,s=>s.factions.caesar.stability=44,
  s=>delete s.lastWarContribution.caesar,
  s=>s.regions.find(r=>r.owner==='caesar').loyalty=29,
  s=>s.regions.filter(r=>r.owner==='caesar').forEach(r=>r.civicSatisfaction=45),
  s=>{s.factions.caesar.treasury=21;s.naval.fleets.filter(f=>f.owner==='caesar').forEach(f=>f.reserve=true)}
 ]){
  const s=crisis();change(s);
  review(s);
  assert.equal(s.factions.caesar.tax,'normal',String(change));
 }
});

test('peace, recovery and failing support end the surcharge, explicit orders retain control',()=>{
 for(const change of [s=>s.wars=[],s=>s.factions.caesar.treasury=50,s=>s.factions.caesar.stability=40]){
  const s=crisis();review(s);change(s);review(s);
  assert.equal(s.factions.caesar.tax,'normal');
  assert.equal(s.factions.caesar.aiWarTax,undefined);
 }
 for(const level of ['normal','low','high']){
  const s=crisis();review(s);setTax(s,'caesar',level);
  s.wars=[];review(s);
  assert.equal(s.factions.caesar.tax,level);
  assert.equal(s.factions.caesar.aiWarTax,undefined);
 }
});

test('a winter surcharge crosses the era boundary without a year zero or a second call',()=>{
 const s=crisis();
 s.year=-1;s.month=12;
 s.lastWarContribution.caesar=s.year*12+s.month;
 review(s);
 assert.equal(s.factions.caesar.tax,'high');
 for(const month of [1,2,3,4]){
  s.year=1;s.month=month;
  s.factions.caesar.treasury=-1;
  review(s);
  assert.equal(s.factions.caesar.tax,month<3?'high':'normal');
 }
});

test('a new municipal call cannot reset the separate tax cooldown',()=>{
 const s=crisis();
 review(s);
 const start=s.aiWarTaxDates.caesar;
 setTax(s,'caesar','normal');
 s.month=6;
 s.lastWarContribution.caesar=s.year*12+s.month;
 review(s);
 assert.equal(s.factions.caesar.tax,'normal');
 assert.equal(s.aiWarTaxDates.caesar,start);
});
