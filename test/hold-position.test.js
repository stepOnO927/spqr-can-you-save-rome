import {afterActionHtml} from '../recon-ui.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,upgradeSave,aiTurn,resolveBattle,region} from '../engine.js';
import {advanceOperationalState,holdPosition} from '../grand-operations.js';

test('repeating a hold order preserves accumulated defensive preparation across reload',()=>{
 const state=newGrandGame('caesar'),unit=army(state,'xiii');
 assert.equal(holdPosition(state,unit.id).ok,true);
 for(let month=0;month<3;month++)advanceOperationalState(state);
 assert.equal(unit.prepared,3);
 assert.equal(holdPosition(state,unit.id).ok,true);
 assert.equal(unit.prepared,3);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(state))),restored=army(loaded,unit.id);
 assert.equal(restored.prepared,3);
 assert.equal(holdPosition(loaded,restored.id).ok,true);
 assert.equal(restored.prepared,3);
});

test('AI hold decisions never grant a free month of defensive preparation',()=>{
 const s=newGrandGame('senate'),a=army(s,'xiii');
 a.lastSiegeCapture={regionId:a.region,year:s.year,month:s.month};
 aiTurn(s,'caesar');
 assert.equal(a.stance,'hold');
 assert.equal(a.prepared,0);
 advanceOperationalState(s);
 assert.equal(a.prepared,1);
 aiTurn(s,'caesar');
 assert.equal(a.prepared,1);
});

test('defenders cannot carry the old position into their retreat and next save',()=>{
 const s=newGrandGame('caesar'),a=army(s,'xiii'),d=army(s,'italy'),target=region(s,d.region);
 d.stance='hold';d.prepared=3;
 a.men=9000;d.men=6000;
 assert.ok(resolveBattle(s,a,d,target));
 assert.ok(d.men>0);
 assert.notEqual(d.region,target.id);
 const loaded=upgradeSave(structuredClone(s));
 advanceOperationalState(loaded);
 assert.equal(army(loaded,d.id).prepared,0);
 assert.equal(army(loaded,d.id).stance,null);
 const b=loaded.battles[0];
 assert.deepEqual(b.defender.preparationPercent,[18]);
 for(const lang of ['en','zh']){
  assert.match(afterActionHtml(b,'senate',lang),/\+18%/);
  assert.doesNotMatch(afterActionHtml(b,'caesar',lang),/\+18%/);
 }
});

test('shared defense records individual preparation and old battle reports remain readable',()=>{
 const s=newGrandGame('senate'),d=army(s,'italy'),a=army(s,'xiii');
 d.stance='hold';d.prepared=2;
 s.armies.push({...d,id:'second-guard',stance:null,prepared:0,characterId:null});
 resolveBattle(s,a,d,region(s,d.region));
 const b=s.battles[0];
 assert.deepEqual(b.defender.preparationPercent,[12,0]);
 assert.match(afterActionHtml(b,'senate','en'),/\+12% \/ \+0%/);
 delete b.defender.preparationPercent;
 assert.doesNotMatch(afterActionHtml(b,'senate','en'),/Defense bonuses by formation/);
});

test('a fresh capture cannot be stripped by a supporting march in either command order',()=>{
 for(const men of [4000,8500])for(const source of ['siege','battle'])for(const age of [0,1]){
  const s=newGrandGame('parthia'),unit=army(s,'viii');
  s.month=2;s.factions.caesar.manpower=0;unit.region='t005';unit.men=men;
  const date={year:s.year,month:s.month-age};
  if(source==='siege')unit.lastSiegeCapture={...date,regionId:unit.region};
  else (s.battles??=[]).unshift({...date,attacker:{owner:'caesar'},defender:{owner:'senate'},attackerWins:true,region:unit.region});
  const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
  aiTurn(loaded,'caesar');
  const guard=army(loaded,'viii'),lead=army(loaded,'xiii');
  assert.equal(lead.move?.to,'italiaN');
  if(age===0){
   assert.ok(!guard.move);
   assert.equal(guard.stance,'hold');
   assert.equal(guard.prepared,0);
   assert.ok(!lead.coordinated);
  }else{
   assert.equal(guard.move?.to,'italiaN');
   assert.ok(guard.coordinated&&lead.coordinated);
  }
 }
});
