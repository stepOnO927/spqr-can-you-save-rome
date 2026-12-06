import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {newGrandGame,upgradeSave,tick,nationalBudget,researchInnovation,adoptIdea,expandIdeaSlot,respondCivilSettlement} from '../engine.js';
import {IDEAS,researchTerms,ideaAdoptionPlan,ideaSlotExpansionCheck} from '../development.js';

// A player-directed Senate campaign, starting with its real treasury, war and
// institutions. No technology, slots, stability, land or money are injected.
const plan={
 government:['senatorial-consultation','harbor-regulation','maritime-administration','provincial-tax-review'],
 culture:['rhetorical-education','cultural-accommodation','naval-engineering-education','maritime-cultural-exchange'],
 economy:['public-works','merchant-patronage','grain-dues-commutation','estate-organization'],
 diplomacy:['diplomatic-accommodation','commercial-agreements','maritime-intelligence','commercial-treaties'],
 military:['legion-training','frontier-defense','naval-crew-training','reserve-mobilization']
};
const planned=Object.values(plan).flat(),years=30,months=years*12;
const seed=Number(process.env.SPQR_SLOT_SEED||101);
assert.ok(Number.isInteger(seed));
assert.equal(new Set(planned).size,20);
assert.ok(planned.every(id=>IDEAS.some(idea=>idea.id===id)));
let state=newGrandGame('senate');
state.seed=seed;
const actions=[],snapshots=[];
let firstTen=null,firstFifteen=null;
for(let month=1;month<=months;month++){
 const owner='senate',d=state.development[owner],f=state.factions[owner];
 if(state.pendingCivilSettlement){const result=respondCivilSettlement(state,false);assert.equal(result.ok,true);actions.push({month,kind:'decline-settlement'})}
 const positions=Object.entries(plan).flatMap(([category,ids])=>ids.map((id,index)=>({category,id,index})));
 if(!d.research){
  const candidate=positions.find(({id})=>{
   const idea=IDEAS.find(item=>item.id===id);
   return !d.knownIdeas.includes(id)&&idea.prerequisites.every(prerequisite=>d.knownIdeas.includes(prerequisite))&&f.treasury>=researchTerms(state,owner,'idea',id).cost+75;
  });
  if(candidate){const result=researchInnovation(state,owner,'idea',candidate.id);assert.equal(result.ok,true);actions.push({month,kind:'research',id:candidate.id})}
 }
 if(!d.adoption){
  const candidate=positions.find(({category,id,index})=>index<3&&d.knownIdeas.includes(id)&&!d.slots[category].includes(id)&&d.slots[category].includes(null)&&ideaAdoptionPlan(state,owner,id,d.slots[category].indexOf(null)).ok&&f.treasury>=IDEAS.find(idea=>idea.id===id).adopt+75);
  if(candidate){const slot=d.slots[candidate.category].indexOf(null),result=adoptIdea(state,owner,candidate.id,slot);assert.equal(result.ok,true);actions.push({month,kind:'adopt',id:candidate.id,slot})}
 }
 if(!d.expansion){
  const candidate=Object.keys(plan).find(category=>{const check=ideaSlotExpansionCheck(state,owner,category);return check.ok&&f.treasury>=check.cost+75});
  if(candidate){const result=expandIdeaSlot(state,owner,candidate);assert.equal(result.ok,true);actions.push({month,kind:'expand',category:candidate,cost:result.cost})}
 }
 tick(state);
 assert.ok(Number.isFinite(state.factions.senate.treasury));
 const slots=Object.values(state.development.senate.slots).reduce((total,row)=>total+row.length,0);
 if(slots>=10&&!firstTen)firstTen=month;
 if(slots===15&&!firstFifteen)firstFifteen=month;
 if(month%24===0){state=upgradeSave(structuredClone(state));const faction=state.factions.senate,development=state.development.senate;snapshots.push({month,slots,active:Object.values(development.slots).flat().filter(Boolean).length,known:development.knownIdeas.length,treasury:faction.treasury,stability:faction.stability,territories:state.regions.filter(region=>region.owner==='senate').length,monthlyBudget:nationalBudget(state,'senate').projectedNet,campaignOutcome:state.campaignOutcome?.winner||null})}
}
if(state.pendingCivilSettlement){const result=respondCivilSettlement(state,false);assert.equal(result.ok,true);actions.push({month:months,kind:'decline-settlement'})}
const d=state.development.senate;
const active=Object.values(d.slots).flat().filter(Boolean);
console.log(JSON.stringify({seed,months,firstTen,firstFifteen,slots:Object.fromEntries(Object.entries(d.slots).map(([category,row])=>[category,row.length])),active,known:d.knownIdeas,actions:actions.length,settlementDeclines:actions.filter(action=>action.kind==='decline-settlement').length,lastActions:actions.slice(-12),snapshots},null,2));
assert.ok(firstTen&&firstFifteen,'the paid campaign must naturally earn ten and fifteen slots');
assert.equal(active.length,15,'all fifteen earned slots must hold active ideas after the long campaign');
assert.equal(new Set(active).size,15,'no idea may be duplicated in multiple slots');
assert.equal(state.pendingCivilSettlement,undefined,'the player must answer an outstanding settlement offer before saving');
if(process.env.SPQR_SLOT_SAVE){await mkdir('outputs',{recursive:true});await writeFile(process.env.SPQR_SLOT_SAVE,JSON.stringify(state))}
