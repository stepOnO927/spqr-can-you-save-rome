import test from 'node:test';
import assert from 'node:assert/strict';
import {aiTurn,newGrandGame,tick,upgradeSave,army,region} from '../engine.js';

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
let january=newGrandGame('parthia');
january.seed=503;
for(let i=1;i<=12;i++){
 tick(january);
 if(i%6===0)january=reload(january);
}

test('VIII sends scouts at Tarraco, takes the second road, then secures the bypassed junction',()=>{
 let s=reload(january);
 const pending=army(s,'viii').reconPending;
 assert.equal(pending.kind,'scouts');
 assert.equal(pending.regionId,'t053');
 assert.equal(army(s,'viii').region,'hispaniaN');
 assert.ok(!s.militaryRecon.some(r=>r.regionId==='t053'&&r.owner==='caesar'));
 tick(s);
 const intel=s.militaryRecon.find(r=>r.armyId==='viii'&&r.regionId==='t053');
 assert.equal(intel.source,'scouts');
 assert.equal(intel.observationMonth,1);
 assert.equal(intel.arrivalMonth,2);
 assert.deepEqual([intel.min,intel.max],[0,500]);
 assert.equal(army(s,'viii').move.to,'t053');
 s=reload(s);tick(s);tick(s);
 assert.equal(army(s,'viii').region,'t053');
 assert.equal(army(s,'viii').move.to,'t052');
 assert.equal(region(s,'t052').owner,'senate');
 tick(s);
 assert.equal(region(s,'t052').owner,'caesar');
});

test('an old, disputed, blind or dangerous report cannot justify the bypass',()=>{
 const feb=reload(january);tick(feb);
 for(const mode of ['low','old','disputed','unknown','strong','hidden']){
  const s=reload(feb),a=army(s,'viii');
  a.move=null;
  const r=s.militaryRecon.find(x=>x.owner==='caesar'&&x.regionId==='t053');
  if(mode==='old')r.observationYear--;
  if(mode==='disputed')s.militaryRecon.push({...r,source:'probe',min:9000,max:12000});
  if(mode==='unknown')r.min=r.max=null;
  if(mode==='strong')r.max=10000;
  if(mode==='hidden')Object.assign(army(s,'pompey'),{region:'t053',men:42000,move:null});
  aiTurn(s,'caesar');
  assert.equal(a.move?.to,['low','hidden'].includes(mode)?'t053':'t052',mode);
 }
});

test('coastal scouting pays the normal price and the longer march needs more stores',()=>{
 for(const food of [15,50]){
  const s=reload(january),a=army(s,'viii'),f=s.factions.caesar;
  a.reconPending=null;
  f.food=food;
  const cash=f.treasury;
  aiTurn(s,'caesar');
  if(food===15){
   assert.ok(!a.reconPending);
   assert.equal(f.food,food);
   continue;
  }
  assert.equal(a.reconPending.regionId,'t055');
  assert.equal(f.food,food-2);
  assert.equal(f.treasury,cash-4);
  tick(s);
  assert.equal(a.move.to,'t055');
  assert.equal(a.move.remaining,3);
 }
});
