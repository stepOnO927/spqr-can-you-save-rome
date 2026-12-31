import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,army,moveArmy,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {restructure,combineForAttack} from '../field-forces.js';
import {advanceExpeditionSupply} from '../expedition-supply.js';
import {prepareRomanSave} from '../roman-save-load.js';

function stock(s){
 const own=s.armies.filter(a=>a.owner===s.player);
 return ['men','fieldRations','provisions','mounted'].map(k=>own.reduce((n,a)=>n+(a[k]||0),0));
}
for(const [side,id] of [['caesar','xiii'],['senate','italy']]){
 test(side+' split, transfer, load and merge conserve soldiers, mounts, and both kinds of food',()=>{
  const s=newGame(side),a=army(s,id);
  a.fieldRations=11830;a.mounted=733;
  const baseline=stock(s),r=restructure(s,id,2501);
  assert.ok(r.ok);
  assert.deepEqual(stock(s),baseline);
  assert.notEqual(army(s,r.id).characterId,a.characterId);
  const restored=prepareRomanSave(JSON.parse(JSON.stringify(s)),upgradeSave);
  assert.deepEqual(stock(restored),baseline);
  assert.ok(restructure(restored,r.id,400,id).ok);
  assert.deepEqual(stock(restored),baseline);
  assert.ok(restructure(restored,r.id,2101,id).ok);
  assert.equal(army(restored,r.id),undefined);
  assert.deepEqual(stock(restored),baseline);
 });
}
test('invalid, cross-theater and foreign transfers are inert',()=>{
 const s=newGame('caesar');
 const prev=JSON.stringify(s);
 for(const count of [-1,0,NaN,Infinity,2.5,99,7199,7200,7201])assert.equal(restructure(s,'xiii',count).ok,false);
 for(const target of ['italy','viii','xiii','unknown'])assert.equal(restructure(s,'xiii',500,target).ok,false);
 assert.equal(restructure(s,'italy',500).ok,false);
 assert.equal(JSON.stringify(s),prev);
});
test('busy troops and sea cargo cannot be disbanded',()=>{
 const s=newGame('caesar'),id=restructure(s,'xiii',500).id,a=army(s,id);
 for(const k of ['move','reorg','siege','training','expedition','seaSupplyCargo']){
  a[k]=({training:1,expedition:{status:'active'},seaSupplyCargo:{stockFood:1,shipments:[]}})[k]||{};
  assert.equal(restructure(s,id,500,'xiii').ok,false);
  delete a[k];
 }
 assert.equal(a.men,500);
});

test('attack consolidation keeps the same stores, equipment, receipts and ancestry as a manual transfer',()=>{
 const s=newGame('caesar'),a=army(s,'xiii'),id=restructure(s,a.id,537).id,b=army(s,id);
 Object.assign(b,{fieldRations:3,provisionsUsed:5997,provisions:7,mounted:120,equipmentMaterials:{weapons:1},
  mergedFrom:['returning-escort'],campPurchaseMonth:s.year*12+s.month,experience:75,fatigue:39});
 Object.assign(a,{fieldRations:100,provisionsUsed:80,provisions:0,mounted:170,equipmentMaterials:{weapons:2}});
 const manual=structuredClone(s),before=stock(s);
 assert.ok(restructure(manual,id,537,a.id).ok);
 let estimate;
 assert.equal(combineForAttack(s,'caesar',a,new Set(),proposal=>{estimate=proposal;return true}),id);
 assert.deepEqual(stock(s),before);
 const m=army(manual,a.id);
 for(const k of ['men','fieldRations','provisions','mounted','provisionsUsed','equipmentMaterials','mergedFrom','campPurchaseMonth'])
  assert.deepEqual(a[k],m[k]);
 assert.equal(a.men,estimate.men);
 for(const k of ['morale','skill','experience'])assert.equal(a[k],Math.round(estimate[k]*10)/10);
 assert.equal(a.fieldRations,103);
 assert.equal(a.provisionsUsed,6077);
 assert.equal(a.provisions,7);
 assert.equal(a.mounted,290);
 assert.equal(a.equipmentMaterials.weapons,3);
 assert.deepEqual(a.mergedFrom,[id,'returning-escort']);
 const loaded=prepareRomanSave(JSON.parse(JSON.stringify(s)),upgradeSave);
 assert.equal(army(loaded,id),undefined);
 assert.equal(army(loaded,a.id).campPurchaseMonth,s.year*12+s.month);
 assert.deepEqual(stock(loaded),before);
});

test('land and sea destinations keep stock and incoming cargo when a full consolidation is attempted',()=>{
 for(const mode of ['sea','land'])for(const inTransit of [true,false]){
  const s=newGame('caesar'),a=army(s,'xiii'),id=restructure(s,a.id,537).id,b=army(s,id);
  b[mode+'SupplyCargo']={stockFood:inTransit?0:3,shipments:inTransit?[{food:2,destination:a.region}]:[]};
  const before=JSON.stringify(s);
  assert.equal(combineForAttack(s,'caesar',a,new Set(),()=>true),null);
  assert.equal(restructure(s,id,537,a.id).reason,'cargo');
  assert.equal(JSON.stringify(s),before);
  assert.ok(restructure(s,id,200,a.id).ok);
  assert.equal(army(s,id).men,337);
  assert.equal(army(s,id)[mode+'SupplyCargo'].stockFood,inTransit?0:3);
 }
});

test('a tactical merge respects reserved columns, ongoing missions and rejected attack estimates',()=>{
 for(const reason of ['reserved','training','expedition','reorg','refused','staff']){
  const s=newGame('caesar'),a=army(s,'xiii'),id=restructure(s,a.id,537).id,b=army(s,id);
  if(reason==='training')b.training=1;
  if(reason==='expedition')b.expedition={status:'active'};
  if(reason==='reorg')b.reorg={};
  if(reason==='staff')b.order={source:'frontier_ai'};
  const before=JSON.stringify(s);
  const merged=combineForAttack(s,'caesar',a,new Set(reason==='reserved'?[id]:[]),proposal=>{
   assert.equal(reason,'refused');assert.equal(proposal.morale,a.morale);
   return false;
  });
  assert.equal(merged,null);
  assert.equal(JSON.stringify(s),before);
 }
});

test('joining an unissued levy rounds a full pack once, without replacing missing stores or erasing paid surplus',()=>{
 for(const [incoming,expected] of [[19,27],[0,9],[32,32]]){
  const s=newGame('caesar'),a=army(s,'xiii'),id=restructure(s,a.id,3000).id,b=army(s,id);
  a.men=6700;a.provisions=incoming;
  delete b.provisions;
  assert.equal(combineForAttack(s,'caesar',b,new Set(),()=>true),a.id);
  assert.equal(b.men,9700);
  assert.equal(b.provisions,expected);
 }
});

test('full mergers at home keep overflow as usable cargo after a save',()=>{
 for(const manual of [false,true]){
  const s=newGame('caesar'),a=army(s,'xiii'),id=restructure(s,a.id,2000).id,b=army(s,id);
  a.provisions=15;b.provisions=12;
  const before=s.factions.caesar.food;
  if(manual)assert.ok(restructure(s,id,b.men,a.id).ok);
  else assert.equal(combineForAttack(s,'caesar',a,new Set(),()=>true),id);
  assert.equal(a.provisions,20);
  assert.deepEqual(a.landSupplyCargo,{stockFood:7,shipments:[]});
  assert.equal(s.factions.caesar.food,before);
  const copy=prepareRomanSave(JSON.parse(JSON.stringify(s)),upgradeSave),unit=army(copy,a.id);
  unit.region='roma';
  advanceExpeditionSupply(copy);
  assert.equal(unit.landSupplyCargo.stockFood,5);
  assert.equal(unit.provisions,20);
  advanceExpeditionSupply(copy);
  assert.equal(unit.landSupplyCargo.stockFood,5);
 }
});

test('full merges reserve room for arriving cargo and reject an overflow atomically',()=>{
 const s=newGame('caesar'),a=army(s,'xiii'),id=restructure(s,a.id,2000).id,b=army(s,id);
 a.provisions=15;b.provisions=12;
 a.landSupplyCargo={stockFood:90,shipments:[{food:4}]};
 const before=JSON.stringify(s);
 assert.equal(combineForAttack(s,'caesar',a,new Set(),()=>true),null);
 assert.equal(restructure(s,id,b.men,a.id).reason,'cargo');
 assert.equal(JSON.stringify(s),before);
 a.landSupplyCargo.shipments[0].food=3;
 assert.ok(restructure(s,id,b.men,a.id).ok);
 assert.equal(a.landSupplyCargo.stockFood,97);
 assert.deepEqual(a.landSupplyCargo.shipments,[{food:3}]);
});

function encounter(reverse,delayed=false){
 const s=newGame('caesar');
 const id=restructure(s,'xiii',2000).id;
 s.armies.push({...army(s,'italy'),id:'guard',men:700,characterId:null});
 if(reverse)s.armies.reverse();
 for(const which of ['xiii',id]){
  assert.ok(moveArmy(s,which,'italiaN').ok);
  army(s,which).move.remaining=1;
 }
 if(delayed)army(s,id).move.paused=true;
 tick(s);
 const at=s.battles.filter(b=>b.region==='italiaN');
 assert.equal(at.length,1);
 return {b:at[0],s,id};
}
test('same-month arrivals fight together and defender array order does not decide the engagement',()=>{
 const {b,s,id}=encounter(false);
 const other=encounter(true).b;
 assert.deepEqual(b.attacker.units,other.attacker.units);
 assert.deepEqual(b.defender.units,other.defender.units);
 assert.equal(b.attackerWins,other.attackerWins);
 assert.equal(b.attacker.men,7200);
 assert.equal(b.defender.men,5900);
 assert.equal(b.attacker.units.reduce((n,u)=>n+u.loss,0),b.lossA);
 assert.equal(b.defender.units.reduce((n,u)=>n+u.loss,0),b.lossD);
 assert.equal(army(s,id).region,army(s,'xiii').region);
 assert.equal(army(s,id).move,null);
 assert.equal(army(s,'xiii').move,null);
});
test('paused troops neither contribute power nor take losses',()=>{
 const {b,s,id}=encounter(false,true);
 assert.equal(b.attacker.men,5200);
 assert.equal(army(s,id).men,2000);
 assert.ok(army(s,id).move.paused);
});

test('one assault draws the largest garrison, never the first array entry, and leaves the reserve in place',()=>{
 for(const reverse of [false,true]){
  const {b,s}=encounter(reverse,true);
  assert.equal(b.defender.id,'italy');
  assert.equal(b.defender.men,5200);
  assert.equal(army(s,'guard').men,700);
  assert.equal(army(s,'guard').region,'italiaN');
  assert.equal(b.ownerAfter,'senate');
 }
});
