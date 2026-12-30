// Paid, continuous strategy contrast from identical Standard openings.
// Military and diplomatic orders are left to the normal AI simulation; this
// isolates the player's development choices, not a complete battle strategy.
import {productiveEstateRegion} from '../local-society.js';
import {fundCivicRelief,emergencyRelease,emergencyReleasePlan} from '../civic-relief.js';
import {reserveFleet} from '../naval.js';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,PLAYABLE,recruit,setTax,nationalBudget,researchInnovation,adoptIdea,respondCivilSettlement} from '../engine.js';
import {IDEAS,researchTerms,ideaAdoptionPlan} from '../development.js';

import {advanceObservedMonth,observationEnd} from './observed-month.mjs';
const allCourts=process.argv.includes('--all-courts');
const flexible=process.argv.includes('--skip-blocked');
const estates=process.env.SPQR_POLICY_GROUP==='estates';
assert.ok(!(estates&&allCourts));
const mobilize=estates&&process.env.SPQR_ESTATE_MOBILIZE==='1';
const recovery=mobilize&&process.env.SPQR_ESTATE_RECOVERY==='1';
const discharge=recovery&&process.env.SPQR_ESTATE_DISCHARGE==='1';
function recover(s,month,orders){
 const f=s.factions.senate;
 if(month===49){
  for(const fleet of [...s.naval.fleets].filter(v=>v.owner==='senate'&&v.port&&!v.order&&!v.reserve)){
   const decision=reserveFleet(s,'senate',fleet.id);
   if(decision.ok)orders.push({month,kind:'reserve',id:fleet.id,saving:decision.saving});
  }
  assert.ok(setTax(s,'senate','high'));
  orders.push({month,kind:'high-tax'});
 }
 if(month===53){
  assert.ok(setTax(s,'senate','normal'));
  orders.push({month,kind:'normal-tax'});
 }
 if(discharge&&month>=53&&f.treasury<0&&nationalBudget(s,'senate').projectedNet<5){
  const choices=emergencyReleasePlan(s)?.options||[];
  const best=choices.sort((a,b)=>b.saving-a.saving||b.remaining-a.remaining)[0];
  if(best?.saving>0){
   const result=emergencyRelease(s,best.id);
   assert.ok(result.ok);
   assert.equal(nationalBudget(s,'senate').projectedNet,best.net);
   orders.push({month,kind:'discharge',id:best.id,men:result.released,saving:result.saving});
  }
 }
 if(f.stability<45&&f.treasury>=10&&f.treasury+nationalBudget(s,'senate').projectedNet>=10){
  const before=f.stability,result=fundCivicRelief(s);
  assert.ok(result.ok);
  assert.equal(f.stability,before+3);
  orders.push({month,kind:'relief',paid:result.cost});
 }
}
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
 const d=s.development[s.player],idea=IDEAS.find(x=>x.id===id);
 return !d.knownIdeas.includes(id)&&idea.prerequisites.every(pre=>d.knownIdeas.includes(pre));
};
function invest(s,plan,month,orders){
 const d=s.development[s.player],f=s.factions[s.player];
 if(!d.research){
  const id=plan.research.find(id=>researchable(s,id)&&f.treasury>=researchTerms(s,s.player,'idea',id).cost+35);
  if(id){const before=f.treasury,quote=researchTerms(s,s.player,'idea',id),result=researchInnovation(s,s.player,'idea',id);assert.equal(result.ok,true,`research ${id}: ${result.reason}`);assert.equal(before-f.treasury,quote.cost,`research payment ${id}`);orders.push({month,kind:'research',id,paid:before-f.treasury,quoted:quote.cost})}
 }
 if(!d.adoption){
  for(const id of plan.adopt){
   if(!d.knownIdeas.includes(id)||Object.values(d.slots).flat().includes(id))continue;
   const idea=IDEAS.find(x=>x.id===id),slot=d.slots[idea.category].indexOf(null);
   const quote=ideaAdoptionPlan(s,s.player,id,slot);
   if(quote.ok&&f.treasury>=quote.cost+35){
    const before=f.treasury,result=adoptIdea(s,s.player,id,slot);
    assert.equal(result.ok,true,`adopt ${id}: ${result.reason}`);
    assert.equal(before-f.treasury,quote.cost,`adoption payment ${id}`);
    orders.push({month,kind:'adopt',id,paid:before-f.treasury,quoted:quote.cost});
    break;
   }
   if(!flexible)break;
   const reason=quote.reason||'reserve';
   if(!orders.some(o=>o.kind==='skip'&&o.id===id&&o.reason===reason))
    orders.push({month,kind:'skip',id,reason});
  }
 }
}
function snapshot(s,month){
 const f=s.factions[s.player],owned=s.regions.filter(r=>r.owner===s.player),d=s.development[s.player],b=nationalBudget(s,s.player);
 const total=key=>owned.reduce((n,r)=>n+(r[key]??0),0);
 const rural=owned.filter(productiveEstateRegion);
 const agriculture=estates?{unpaidMonths:f.unpaidMonths||0,desertions:s.campaignEvents.filter(e=>e.type==='armyArrears').reduce((sum,e)=>sum+e.departed,0),capacity:b.foodCapacity,rural:rural.length,distressed:rural.filter(r=>r.civicSatisfaction<35).length,foodDelta:b.estateFood+b.seasonalFood-b.tenantFood,ruralPopulation:rural.reduce((n,r)=>n+r.population,0)}:{};
 return {month,...agriculture,treasury:f.treasury,food:f.food,manpower:f.manpower,stability:f.stability,legitimacy:f.legitimacy,budget:b.projectedNet,foodNet:b.foodNet,territories:owned.length,loyalty:Math.round(total('loyalty')/Math.max(1,owned.length)),satisfaction:Math.round(total('civicSatisfaction')/Math.max(1,owned.length)),lowLoyalty:owned.filter(r=>(r.loyalty??70)<40).length,armies:s.armies.filter(a=>a.owner===s.player).length,troops:s.armies.filter(a=>a.owner===s.player).reduce((n,a)=>n+a.men,0),battles:s.battles.length,known:d.knownIdeas.length,active:Object.values(d.slots).flat().filter(Boolean),civilWar:s.wars.some(w=>w.includes('senate')&&w.includes('caesar')),outcome:s.campaignOutcome?.kind||null};
}
if(allCourts){
 // Match the order of studies even in the no-adoption control.
 const shared=[...new Set(plans.coercive.research.flatMap((id,i)=>[id,plans.civic.research[i]]).filter(Boolean))];
 plans.control={adopt:[]};
 for(const plan of Object.values(plans))plan.research=shared;
}
for(const court of allCourts?PLAYABLE:['senate'])for(const seed of seeds){
 const runs=Object.entries(plans).map(([name,plan])=>({name,plan,state:newGrandGame(court),months:0,debt:0,hunger:0,orders:[],snapshots:[]}));
 for(const run of runs)run.state.seed=seed;
 for(let month=1;month<=duration;month++)for(const run of runs){
  let s=run.state;
  if(s.achievementState?.finalized)continue;
  if(s.pendingCivilSettlement){const result=respondCivilSettlement(s,false);assert.equal(result.ok,true);run.orders.push({month,kind:'decline-settlement'})}
  invest(s,run.plan,month,run.orders);
  if(mobilize&&month>=12&&month<=26){
   const site=s.regions.filter(r=>r.owner==='senate').sort((a,b)=>b.loyalty-a.loyalty)[0];
   const ok=site&&recruit(s,site.id,'senate');
   run.orders.push({month,kind:ok?'levy':'unfunded',site:site?.id});
  }
  if(recovery&&month>=49)recover(s,month,run.orders);
  assert.ok(advanceObservedMonth(s));
  run.months++;
  const f=s.factions[court];
  assert.ok([f.treasury,f.food,f.stability].every(Number.isFinite));
  if(f.treasury<0)run.debt++;
  if(f.food<=0)run.hunger++;
  if(month%(allCourts?12:24)===0){
   const before=snapshot(s,month);
   s=upgradeSave(JSON.parse(JSON.stringify(s)));
   run.state=s;
   assert.deepEqual(snapshot(s,month),before,`save changed ${court}/${seed}/${run.name}/${month}`);
  }
  if(s.achievementState?.finalized||(mobilize&&month%6===0)||[12,36,60,120,180,240,300,360].includes(month)||month===duration)run.snapshots.push(snapshot(s,month));
 }
 console.log(JSON.stringify({court,seed,runs:runs.map(({name,orders,snapshots,state,months,debt,hunger})=>({
  name,orders,snapshots,debt,hunger,...observationEnd(state,duration,months)
 }))}));
}
