// Hold player orders and initial resources fixed to inspect the continuing
// government idea effects; other courts still use the ordinary simulation.
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick,nationalBudget,respondCivilSettlement} from '../engine.js';

const seeds=(process.env.SPQR_GOVERNMENT_SEEDS||'101,503,2027').split(',').map(Number);
const months=Number(process.env.SPQR_GOVERNMENT_MONTHS||120);
assert.ok(seeds.every(Number.isInteger)&&Number.isInteger(months)&&months>=12&&months<=240);
for(const seed of seeds){
 const runs=['none','central-administration','senatorial-consultation'].map(idea=>{
  const state=newGrandGame('senate');state.seed=seed;
  if(idea!=='none'){
   state.development.senate.knownIdeas.push(idea);
   state.development.senate.slots.government[0]=idea;
  }
  return {idea,state,initialIds:state.regions.filter(r=>r.owner==='senate').map(r=>r.id),snapshots:[]};
 });
 const snapshot=(run,month)=>{
  const s=run.state,owned=s.regions.filter(r=>r.owner==='senate'),original=run.initialIds.map(id=>s.regions.find(r=>r.id===id)),retained=original.filter(r=>r.owner==='senate'),f=s.factions.senate,b=nationalBudget(s,'senate');
  const average=(regions,key)=>Math.round(regions.reduce((sum,r)=>sum+(r[key]??0),0)/Math.max(1,regions.length));
  return {month,territories:owned.length,initialRetained:retained.length,initialLoyalty:average(retained,'loyalty'),initialSatisfaction:average(retained,'civicSatisfaction'),initialLow:retained.filter(r=>r.loyalty<40).length,allOwnedLoyalty:average(owned,'loyalty'),allOwnedLow:owned.filter(r=>r.loyalty<40).length,treasury:f.treasury,budget:b.projectedNet,stability:f.stability,rebellion:s.wars.some(w=>w.includes('senate')&&w.includes('rebels')),civilOutcome:s.civilWarOutcome?.winner||null};
 };
 for(let month=1;month<=months;month++)for(const run of runs){
  let s=run.state;
  if(s.pendingCivilSettlement)assert.equal(respondCivilSettlement(s,false).ok,true);
  tick(s);
  if(month%24===0){const before=JSON.stringify(snapshot(run,month));s=upgradeSave(structuredClone(s));run.state=s;assert.equal(JSON.stringify(snapshot(run,month)),before,`save upgrade changed government audit ${seed}/${run.idea}/${month}`)}
  if([3,12,36,60,120,180,240].includes(month)||month===months)run.snapshots.push(snapshot(run,month));
 }
 if(months>=120){
  const [baseline,central,consultation]=runs.map(run=>run.snapshots.find(point=>point.month===120));
  assert.ok(central.initialLoyalty>=baseline.initialLoyalty-12,`${seed}: central policy must not drain the home realm`);
  assert.ok(central.allOwnedLow<Math.max(5,central.territories/10),`${seed}: central policy must not make most territories rebellious`);
  assert.ok(central.treasury>=baseline.treasury-100,`${seed}: central policy must not lose more tax than it earns across the realm`);
  assert.ok(consultation.initialLoyalty<=baseline.initialLoyalty+12,`${seed}: consultation must not provide unlimited provincial loyalty`);
  assert.ok(consultation.stability<=85,`${seed}: consultation must not guarantee maximum national stability`);
 }
 console.log(JSON.stringify({seed,runs:runs.map(({idea,snapshots})=>({idea,snapshots}))}));
}
