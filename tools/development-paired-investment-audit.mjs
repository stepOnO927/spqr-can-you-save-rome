import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick,nationalBudget,researchInnovation,adoptIdea,expandIdeaSlot,respondCivilSettlement} from '../engine.js';
import {IDEAS,researchTerms,ideaAdoptionPlan,ideaSlotExpansionCheck} from '../development.js';

// Both runs start from the same Senate state and answer the same civil-war
// question. The funded run makes paid development decisions; the other does
// not. Later wars can diverge, so a treasury gap is not a policy effect size.
const plan={
 government:['senatorial-consultation','harbor-regulation','maritime-administration','provincial-tax-review'],
 culture:['rhetorical-education','cultural-accommodation','naval-engineering-education','maritime-cultural-exchange'],
 economy:['public-works','merchant-patronage','grain-dues-commutation','estate-organization'],
 diplomacy:['diplomatic-accommodation','commercial-agreements','maritime-intelligence','commercial-treaties'],
 military:['legion-training','frontier-defense','naval-crew-training','reserve-mobilization']
};
const positions=Object.entries(plan).flatMap(([category,ids])=>ids.map((id,index)=>({category,id,index})));
const seeds=(process.env.SPQR_PAIRED_SEEDS||'101,503,2027').split(',').map(Number);
const months=Number(process.env.SPQR_PAIRED_MONTHS||360);
assert.ok(seeds.length&&seeds.every(Number.isInteger)&&Number.isInteger(months)&&months>=36&&months<=360);
assert.equal(new Set(positions.map(item=>item.id)).size,20);
assert.ok(positions.every(item=>IDEAS.some(idea=>idea.id===item.id)));

function invest(state,month,actions){
 const owner='senate',d=state.development[owner],f=state.factions[owner];
 if(!d.research){
  const next=positions.find(({id})=>{const idea=IDEAS.find(item=>item.id===id);return !d.knownIdeas.includes(id)&&idea.prerequisites.every(pre=>d.knownIdeas.includes(pre))&&f.treasury>=researchTerms(state,owner,'idea',id).cost+75});
  if(next){const result=researchInnovation(state,owner,'idea',next.id);assert.equal(result.ok,true);actions.push({month,kind:'research',id:next.id})}
 }
 if(!d.adoption){
  const next=positions.find(({category,id,index})=>index<3&&d.knownIdeas.includes(id)&&!d.slots[category].includes(id)&&d.slots[category].includes(null)&&ideaAdoptionPlan(state,owner,id,d.slots[category].indexOf(null)).ok&&f.treasury>=IDEAS.find(idea=>idea.id===id).adopt+75);
  if(next){const result=adoptIdea(state,owner,next.id,d.slots[next.category].indexOf(null));assert.equal(result.ok,true);actions.push({month,kind:'adopt',id:next.id})}
 }
 if(!d.expansion){
  const next=Object.keys(plan).find(category=>{const check=ideaSlotExpansionCheck(state,owner,category);return check.ok&&f.treasury>=check.cost+75});
  if(next){const result=expandIdeaSlot(state,owner,next);assert.equal(result.ok,true);actions.push({month,kind:'expand',category:next})}
 }
}

function snapshot(state,month){
 const f=state.factions.senate,d=state.development.senate;
 const budget=nationalBudget(state,'senate'),activeIds=Object.values(d.slots).flat().filter(Boolean);
 return {month,treasury:f.treasury,monthlyBudget:budget.projectedNet,stability:f.stability,stabilityFlow:budget.stability,territories:state.regions.filter(region=>region.owner==='senate').length,buildings:state.regions.filter(region=>region.owner==='senate').reduce((n,region)=>n+region.buildings.length,0),knownIdeas:d.knownIdeas.length,activeIdeas:activeIds.length,activeIds,slots:Object.values(d.slots).reduce((n,row)=>n+row.length,0),fieldTroops:state.armies.filter(army=>army.owner==='senate').reduce((n,army)=>n+army.men,0),civilWar:state.wars.some(war=>war.includes('caesar')&&war.includes('senate')),campaignOutcome:state.campaignOutcome?.kind||null};
}

for(const seed of seeds){
 const runs=[{name:'no-player-development',state:newGrandGame('senate'),actions:[],snapshots:[]},{name:'funded-player-development',state:newGrandGame('senate'),actions:[],snapshots:[]}];
 for(const run of runs)run.state.seed=seed;
 for(let month=1;month<=months;month++)for(const run of runs){
  let state=run.state;
  if(state.pendingCivilSettlement){assert.equal(respondCivilSettlement(state,false).ok,true);run.actions.push({month,kind:'decline-settlement'})}
  if(run.name==='funded-player-development')invest(state,month,run.actions);
  tick(state);
  assert.ok(Number.isFinite(state.factions.senate.treasury));
  if(month%24===0){state=upgradeSave(structuredClone(state));run.state=state}
  if([12,36,120,240,360].includes(month)||month===months)run.snapshots.push(snapshot(state,month));
 }
 console.log(JSON.stringify({seed,runs:runs.map(({name,actions,snapshots})=>({name,actions:actions.reduce((t,a)=>(t[a.kind]=(t[a.kind]||0)+1,t),{}),snapshots}))}));
}
