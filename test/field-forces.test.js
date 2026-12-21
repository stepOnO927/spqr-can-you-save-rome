import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,army,moveArmy,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {restructure} from '../field-forces.js';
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
