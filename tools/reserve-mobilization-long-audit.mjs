// Matched passive Senate futures expose the long-run policy cost. These do
// not demonstrate the value of the recruit-morale benefit: the player gives
// no new levy order. The paid browser route tests that separate action.
import assert from 'node:assert/strict';
import {newGrandGame,tick,nationalBudget,respondCivilSettlement} from '../engine.js';

for(const seed of [101,503,2027]){
 const opening=newGrandGame('senate');opening.seed=seed;
 const runs=['control','reserve'].map(name=>{const s=structuredClone(opening);s.development.senate.knownIdeas.push('legion-training','reserve-mobilization');if(name==='reserve')s.development.senate.slots.military[0]='reserve-mobilization';return {name,s,records:[]}});
 for(let month=1;month<=120;month++)for(const run of runs){
  const s=run.s;
  if(s.pendingCivilSettlement)respondCivilSettlement(s,false);
  tick(s);
  if([1,12,24,36,60,84,120].includes(month)){
   const f=s.factions.senate,b=nationalBudget(s,'senate');
   run.records.push({month,stability:f.stability,treasury:f.treasury,manpower:f.manpower,food:f.food,territories:s.regions.filter(r=>r.owner==='senate').length,troops:s.armies.filter(a=>a.owner==='senate').reduce((n,a)=>n+a.men,0),war:s.wars.some(w=>w.includes('senate')&&w.includes('caesar')),budgetStability:b.stability,outcome:s.campaignOutcome?.kind||null});
  }
 }
 const [control,reserve]=runs.map(run=>run.records);
 for(const month of [36,60,120]){
  const without=control.find(row=>row.month===month),withIdea=reserve.find(row=>row.month===month);
  assert.equal(withIdea.stability,without.stability,`no passive stability drain at seed ${seed}, month ${month}`);
  assert.equal(withIdea.manpower-without.manpower,month*120,`monthly reserve levy gain at seed ${seed}, month ${month}`);
  assert.equal(withIdea.treasury-without.treasury,-month*2,`monthly upkeep at seed ${seed}, month ${month}`);
 }
 console.log(JSON.stringify({seed,runs:runs.map(({name,records})=>({name,records}))}));
}
