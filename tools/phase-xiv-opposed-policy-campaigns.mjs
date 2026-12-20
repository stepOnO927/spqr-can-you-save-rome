// Paid, continuous strategy contrast from identical Standard Senate openings.
// Military and diplomatic orders are left to the normal AI simulation; this
// isolates the player's development choices, not a complete battle strategy.
import {productiveEstateRegion} from '../local-society.js';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick,recruit,nationalBudget,researchInnovation,adoptIdea,respondCivilSettlement} from '../engine.js';
import {IDEAS,researchTerms,ideaAdoptionPlan} from '../development.js';

const estates=process.env.SPQR_POLICY_GROUP==='estates';
const mobilize=estates&&process.env.SPQR_ESTATE_MOBILIZE==='1';
const plans=estates?Object.fromEntries(['control','estate-labor-control','negotiated-crop-shares','seasonal-labor-contracts'].map(id=>[id,{
 research:['public-works','estate-organization',...(id==='control'?[]:[id])],
 adopt:id==='control'?[]:[id]
}])):{
 coercive:{
  research:['legion-training','central-administration','hardline-diplomacy','public-works','estate-organization','ancestral-rites'],
  adopt:['legion-training','central-administration','hardline-diplomacy','estate-organization','ancestral-rites']
 },
 civic:{
  research:['frontier-defense','senatorial-consultation','diplomatic-accommodation','public-works','rhetorical-education'],
  adopt:['frontier-defense','senatorial-consultation','diplomatic-accommodation','public-works','rhetorical-education']
 }
};
const seeds=(process.env.SPQR_POLICY_SEEDS||'101,503,2027').split(',').map(Number);
const duration=Number(process.env.SPQR_POLICY_MONTHS||240);
assert.ok(seeds.length&&seeds.every(Number.isInteger)&&Number.isInteger(duration)&&duration>=36&&duration<=360);
for(const plan of Object.values(plans)){
 if(!estates)assert.equal(plan.adopt.length,5);
 assert.equal(new Set(plan.adopt.map(id=>IDEAS.find(idea=>idea.id===id)?.category)).size,plan.adopt.length);
 assert.ok(plan.adopt.every(id=>plan.research.includes(id)));
}
const researchable=(s,id)=>{
 const d=s.development.senate,idea=IDEAS.find(x=>x.id===id);
 return !d.knownIdeas.includes(id)&&idea.prerequisites.every(pre=>d.knownIdeas.includes(pre));
};
function invest(s,plan,month,orders){
 const d=s.development.senate,f=s.factions.senate;
 if(!d.research){
  const id=plan.research.find(id=>researchable(s,id)&&f.treasury>=researchTerms(s,'senate','idea',id).cost+35);
  if(id){const before=f.treasury,quote=researchTerms(s,'senate','idea',id),result=researchInnovation(s,'senate','idea',id);assert.equal(result.ok,true,`research ${id}: ${result.reason}`);assert.equal(before-f.treasury,quote.cost,`research payment ${id}`);orders.push({month,kind:'research',id,paid:before-f.treasury,quoted:quote.cost})}
 }
 if(!d.adoption){
  const id=plan.adopt.find(id=>d.knownIdeas.includes(id)&&!Object.values(d.slots).flat().includes(id));
  if(id){const idea=IDEAS.find(x=>x.id===id),slot=d.slots[idea.category].indexOf(null);
   if(slot>=0){const quote=ideaAdoptionPlan(s,'senate',id,slot);
    if(quote.ok&&f.treasury>=quote.cost+35){const before=f.treasury,result=adoptIdea(s,'senate',id,slot);assert.equal(result.ok,true,`adopt ${id}: ${result.reason}`);assert.equal(before-f.treasury,quote.cost,`adoption payment ${id}`);orders.push({month,kind:'adopt',id,paid:before-f.treasury,quoted:quote.cost})}
   }
  }
 }
}
function snapshot(s,month){
 const f=s.factions.senate,owned=s.regions.filter(r=>r.owner==='senate'),d=s.development.senate,b=nationalBudget(s,'senate');
 const total=key=>owned.reduce((n,r)=>n+(r[key]??0),0);
 const rural=owned.filter(productiveEstateRegion);
 const agriculture=estates?{unpaidMonths:f.unpaidMonths||0,desertions:s.campaignEvents.filter(e=>e.type==='armyArrears').reduce((sum,e)=>sum+e.departed,0),capacity:b.foodCapacity,rural:rural.length,distressed:rural.filter(r=>r.civicSatisfaction<35).length,foodDelta:b.estateFood+b.seasonalFood-b.tenantFood,ruralPopulation:rural.reduce((n,r)=>n+r.population,0)}:{};
 return {month,...agriculture,treasury:f.treasury,food:f.food,manpower:f.manpower,stability:f.stability,legitimacy:f.legitimacy,budget:b.projectedNet,foodNet:b.foodNet,territories:owned.length,loyalty:Math.round(total('loyalty')/owned.length),satisfaction:Math.round(total('civicSatisfaction')/owned.length),lowLoyalty:owned.filter(r=>(r.loyalty??70)<40).length,armies:s.armies.filter(a=>a.owner==='senate').length,troops:s.armies.filter(a=>a.owner==='senate').reduce((n,a)=>n+a.men,0),battles:s.battles.length,known:d.knownIdeas.length,active:Object.values(d.slots).flat().filter(Boolean),civilWar:s.wars.some(w=>w.includes('senate')&&w.includes('caesar')),outcome:s.campaignOutcome?.kind||null};
}
for(const seed of seeds){
 const runs=Object.entries(plans).map(([name,plan])=>({name,plan,state:newGrandGame('senate'),orders:[],snapshots:[]}));
 for(const run of runs)run.state.seed=seed;
 for(let month=1;month<=duration;month++)for(const run of runs){
  let s=run.state;
  if(s.pendingCivilSettlement){const result=respondCivilSettlement(s,false);assert.equal(result.ok,true);run.orders.push({month,kind:'decline-settlement'})}
  invest(s,run.plan,month,run.orders);
  if(mobilize&&month>=12&&month<=26){
   const site=s.regions.filter(r=>r.owner==='senate').sort((a,b)=>b.loyalty-a.loyalty)[0];
   const ok=site&&recruit(s,site.id,'senate');
   run.orders.push({month,kind:ok?'levy':'unfunded',site:site?.id});
  }
  tick(s);
  assert.ok(Number.isFinite(s.factions.senate.treasury)&&Number.isFinite(s.factions.senate.stability));
  if(month%24===0){const before=JSON.stringify(snapshot(s,month));s=upgradeSave(estates?JSON.parse(JSON.stringify(s)):structuredClone(s));run.state=s;assert.equal(JSON.stringify(snapshot(s,month)),before,`save upgrade changed policy campaign ${seed}/${run.name}/${month}`)}
  if((mobilize&&month%6===0)||[12,36,60,120,180,240,300,360].includes(month)||month===duration)run.snapshots.push(snapshot(s,month));
 }
 console.log(JSON.stringify({seed,runs:runs.map(({name,orders,snapshots})=>({name,orders,snapshots}))}));
}
