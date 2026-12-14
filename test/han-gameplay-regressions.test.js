import assert from 'node:assert/strict';
import test from 'node:test';
import {newHanGame,tick,serialize} from '../han/engine.js?v=world-main-merge-1';
import {prepareHanSave} from '../han/save-load.js';
import {templateStats,neighbours} from '../han/military.js';
import {actionReasonName} from '../han/action-feedback.js';

function threeCourts({seed=123}={}) {
 const state=newHanGame('han',{seed});
 const place=state.regions.find(r=>r.id==='changan');
 const forces=['han','huhanye','zhizhi'].map((owner,i)=>({
  ...structuredClone(state.armies.find(a=>a.owner===owner)),
  id:'audit-'+owner,owner,region:place.id,men:i?25000:1500,morale:80,supply:100,move:null,forming:0
 }));
 state.armies=forces;
 state.wars=[['han','huhanye'],['han','zhizhi']];
 return {state,place,forces};
}

test('a defeated army that retreated cannot fight a second enemy in the old theater',()=>{
 const {state,place,forces}=threeCourts();
 tick(state);
 const engagements=state.log.filter(e=>e.kind==='war'&&e.region===place.id&&e.parties?.includes('han'));
 assert.equal(engagements.length,1);
 assert.deepEqual(engagements[0].parties,['huhanye','han']);
 assert.notEqual(forces[0].region,place.id);
 assert.ok(forces[0].men>0);
});

test('independent siege forces neither pool their siege strength nor interrupt an ongoing claimant',()=>{
 const {state,place,forces}=threeCourts();
 state.armies=forces.slice(1);
 forces[1].men=1000;forces[2].men=2500;
 place.fort=6;
 place.siege={by:'zhizhi',months:1,need:10};
 const expected=Math.max(1,Math.round(1+place.fort*1.5-templateStats(forces[2].template).siege*forces[2].men/1000*.15));
 tick(state);
 assert.equal(place.owner,'han');
 assert.deepEqual(place.siege,{by:'zhizhi',months:2,need:expected});
});

test('a moving defender does not block an otherwise uncontested siege',()=>{
 const {state,place,forces}=threeCourts();
 const [defender,besieger]=forces;
 state.armies=[defender,besieger];forces[1].men=1000;place.fort=6;
 defender.move={to:neighbours(place.id)[0],from:place.id,months:3};
 tick(state);
 assert.ok(defender.move);
 assert.equal(place.siege?.by,'huhanye');
 assert.equal(place.siege?.months,1);
});

test('standalone Han saves reject malformed candidates before replacing the current campaign',()=>{
 const state=newHanGame('han',{seed:123});
 const original=serialize(state);
 const valid=prepareHanSave(original);
 assert.equal(valid.player,'han');
 assert.equal(valid.month,state.month);
 for(const corrupt of [
  s=>{s.month=13},
  s=>{s.player=null},
  s=>{s.regions.push(structuredClone(s.regions[0]))},
  s=>{s.armies[0].region='missing'},
  s=>{delete s.factions.han.grain}
 ]){
  const candidate=JSON.parse(original);
  corrupt(candidate);
  const before=JSON.stringify(candidate);
  assert.throws(()=>prepareHanSave(candidate));
  assert.equal(JSON.stringify(candidate),before,'validation must not mutate its caller');
 }
 assert.equal(serialize(state),original);
});

test('Han court and march errors are player-facing in both languages',()=>{
 assert.equal(actionReasonName('no_access'),'No passage agreement or state of war permits entry');
 assert.equal(actionReasonName('no_access',1),'尚无通行权或战争状态');
 assert.equal(actionReasonName('requires_liu_clan'),'The position requires a verified Liu clan member');
 assert.equal(actionReasonName('not_a_known_reason',1),'当前条件下无法执行');
});
