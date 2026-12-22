import assert from 'node:assert/strict';
import test from 'node:test';
import {newGrandGame,tick,nationalBudget} from '../engine.js';
import {adoptIdea,removeIdea,expandIdeaSlot,activeEffects,advanceDevelopment,cancelIdeaAdoption} from '../development.js';
import {exportCampaign,importCampaign} from '../save-files.js';
import {readCurrentCampaign,writeCurrentCampaign} from '../current-campaign.js';

const reload=s=>importCampaign(exportCampaign(s));
const setup=()=>{
 const s=newGrandGame('senate');
 s.development.senate.knownIdeas.push('legion-training','frontier-defense','central-administration',
 'provincial-autonomy','diplomatic-accommodation','hardline-diplomacy','public-works','rhetorical-education');
 return s;
};
test('a damaged save yields exactly five categories and one effect per legal idea',()=>{
 const s=setup(),d=s.development.senate;
 d.slots={military:['legion-training','legion-training',null,'frontier-defense'],
  government:['central-administration','provincial-autonomy'],culture:['legion-training'],
  diplomacy:['diplomatic-accommodation','hardline-diplomacy'],economy:'public-works',extra:['legion-training']};
 d.expansion={category:'retired',remaining:1};
 d.adoption={category:'culture',ideaId:'frontier-defense',remaining:1,slot:0};
 const loaded=reload(s),fixed=loaded.development.senate;
 assert.deepEqual(fixed.slots,{military:['legion-training',null,null],government:['central-administration',null],
  culture:[null],diplomacy:['diplomatic-accommodation',null],economy:[null]});
 assert.equal(fixed.expansion,null);
 assert.equal(fixed.adoption,null);
 assert.equal(activeEffects(loaded,'senate').recruitMorale,6);
 assert.match(loaded.log[0].zh,/读档/);
 assert.match(loaded.log[0].en,/Save recovery/);
 assert.equal(loaded.factions.senate.treasury,s.factions.senate.treasury);
 const again=reload(loaded);
 assert.deepEqual(again.log,loaded.log);
 assert.deepEqual(again.development.senate.slots,fixed.slots);
 tick(again);
 assert.equal(activeEffects(again,'senate').recruitMorale,6);
});
test('incompatible or stale pending orders cannot activate or exceed the slot cap',()=>{
 for(const [slot,ideaId,old] of [[1,'legion-training',null],[3,'frontier-defense',null],
 [1,'frontier-defense','legion-training'],[1,'unknown',null],[1,'field-reconnaissance',null],[0,undefined,'legion-training']]){
  const s=setup(),d=s.development.senate;
  d.slots.military=['legion-training',null,null];
  d.adoption={category:'military',slot,remaining:1,ideaId,old};
  d.expansion={category:'military',remaining:1};
  const loaded=reload(s);
  advanceDevelopment(loaded);
  assert.deepEqual(loaded.development.senate.slots.military,d.slots.military);
  assert.equal(loaded.development.senate.adoption,null);
  assert.equal(loaded.development.senate.expansion,null);
 }
});
test('five paid adoptions, replacement, cancellation, expansion and repeal survive repeated saves',()=>{
 const s=setup(),side='senate';
 s.factions[side].treasury=500;
 let copy=reload(s);
 function compare(){
  copy=reload(copy);
  assert.deepEqual(copy.development[side],s.development[side]);
  assert.deepEqual(copy.factions[side],s.factions[side]);
  assert.deepEqual(activeEffects(copy,side),activeEffects(s,side));
  assert.equal(nationalBudget(copy,side).projectedNet,nationalBudget(s,side).projectedNet);
  assert.ok(!copy.log.some(x=>x.en?.includes('Save recovery')));
 }
 function order(fn,...args){
  for(const state of [s,copy])assert.ok(fn(state,side,...args).ok);
  compare();
 }
 function wait(){
  for(let i=0;i<12&&(s.development[side].adoption||s.development[side].expansion);i++){
   advanceDevelopment(s);advanceDevelopment(copy);compare();
  }
  assert.equal(s.development[side].adoption,null);
  assert.equal(s.development[side].expansion,null);
 }
 for(const id of ['legion-training','central-administration','hardline-diplomacy','public-works','rhetorical-education']){
  order(adoptIdea,id);wait();
 }
 order(expandIdeaSlot,'military');
 order(adoptIdea,'diplomatic-accommodation');wait();
 assert.deepEqual(copy.development[side].slots.diplomacy,['diplomatic-accommodation']);
 order(adoptIdea,'frontier-defense');order(cancelIdeaAdoption);
 order(removeIdea,'military');wait();
 assert.deepEqual(copy.development[side].slots.military,[null,null]);
 assert.equal(activeEffects(copy,side).recruitMorale,undefined);
});
test('auto recovery preserves enacted legacy policies and repairs the other courts silently',()=>{
 const state=setup(),d=state.development.senate;
 delete d.knownIdeas;
 d.slots.military=['legion-training'];
 state.development.caesar.expansion={category:'missing',remaining:1};
 const cache=new Map(),storage={setItem:(k,v)=>cache.set(k,v),getItem:k=>cache.get(k)};
 writeCurrentCampaign(storage,state);
 const loaded=readCurrentCampaign(storage);
 assert.deepEqual(loaded.development.senate.knownIdeas,['legion-training']);
 assert.equal(loaded.development.caesar.expansion,null);
 assert.deepEqual(loaded.log,state.log);
});
