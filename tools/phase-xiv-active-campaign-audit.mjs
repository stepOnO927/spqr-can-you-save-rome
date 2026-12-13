import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick,nationalBudget,researchInnovation,adoptIdea,startConstruction,constructionCheck} from '../engine.js';
import {IDEAS,MATERIALS,BUILDINGS,researchTerms,activeEffects,removeIdea} from '../development.js';

// Follow paid, player-issued development decisions for three different courts.
// The optional 120-month run exposes longer fiscal and supply consequences;
// neither horizon is an automatic winning strategy.
const duration=Number(process.env.SPQR_AUDIT_MONTHS||36);
assert.ok([36,120].includes(duration),'supported development audit horizons are 36 and 120 months');
const seed=process.env.SPQR_AUDIT_SEED===undefined?null:Number(process.env.SPQR_AUDIT_SEED);
assert.ok(seed===null||Number.isInteger(seed),'development audit seed must be an integer');
const plans={
 egypt:{ideas:['egyptian-multiscript-decrees','central-administration','diplomatic-accommodation','public-works','cultural-accommodation'],materials:['grain-processing','water-control'],buildings:['grain-mill','irrigation']},
 parthia:{ideas:['parthian-arrow-trains','central-administration','hardline-diplomacy','estate-organization','rhetorical-education'],materials:['craft-workshops','roadmaking'],buildings:['workshop','road']},
 parthiaWithdraw:{owner:'parthia',retireAt:12,maxProjects:1,ideas:['parthian-arrow-trains'],materials:['roadmaking'],buildings:['road']},
 parthiaWorkshopFirst:{owner:'parthia',materialsFirst:true,maxProjects:1,ideas:['parthian-arrow-trains'],materials:['craft-workshops'],buildings:['workshop']},
 bosporus:{ideas:['bosporan-grain-stewardship','central-administration','diplomatic-accommodation','public-works','rhetorical-education'],materials:['craft-workshops','roadmaking'],buildings:['workshop','road']},
 egyptWorkshopFirst:{owner:'egypt',materialsFirst:true,maxProjects:1,ideas:['egyptian-multiscript-decrees','diplomatic-accommodation'],materials:['craft-workshops'],buildings:['workshop']},
 bosporusWorkshopFirst:{owner:'bosporus',materialsFirst:true,maxProjects:1,ideas:['bosporan-grain-stewardship'],materials:['craft-workshops'],buildings:['workshop']}
};
let parthiaBeforeWithdrawal=null;
for(const [route,plan] of Object.entries(plans)){
 const owner=plan.owner||route;
 let state=newGrandGame(owner),actions=[],checkpoints=[];
 if(seed!==null)state.seed=seed;
 for(let month=0;month<duration;month++){
  if(month===18||month===60)state=upgradeSave(JSON.parse(JSON.stringify(state)));
  const d=state.development[owner],f=state.factions[owner];
  if(month===plan.retireAt){const result=removeIdea(state,owner,'military',0);assert.equal(result.ok,true,'the player must be able to withdraw an unaffordable policy before the treasury runs out');actions.push('withdraw parthian-arrow-trains')}
  const waitingForConstruction=plan.materialsFirst&&plan.buildings.some(id=>{const building=BUILDINGS.find(item=>item.id===id);return building&&d.knownMaterial.includes(building.tech)&&!state.regions.some(r=>r.owner===owner&&(r.buildings.includes(id)||r.construction?.buildingId===id))});
  if(!d.research&&!waitingForConstruction){
   const ideaChoices=plan.ideas.map(id=>['idea',id]),materialChoices=plan.materials.map(id=>['material',id]);
   const choices=plan.materialsFirst?[...materialChoices,...ideaChoices]:[...ideaChoices,...materialChoices];
   const choice=choices.find(([branch,id])=>{
    const item=(branch==='idea'?IDEAS:MATERIALS).find(x=>x.id===id),known=d[branch==='idea'?'knownIdeas':'knownMaterial'];
    return item&&!known.includes(id)&&item.prerequisites.every(prerequisite=>known.includes(prerequisite))&&f.treasury>=researchTerms(state,owner,branch,id).cost+12;
   });
   if(choice&&researchInnovation(state,owner,...choice).ok)actions.push(`research ${choice[1]}`);
  }
  if(!d.adoption){
   const idea=(month>=plan.retireAt?[]:plan.ideas).map(id=>IDEAS.find(x=>x.id===id)).find(item=>item&&d.knownIdeas.includes(item.id)&&!d.slots[item.category].includes(item.id)&&d.slots[item.category].includes(null)&&f.treasury>=item.adopt+12);
   if(idea&&adoptIdea(state,owner,idea.id,d.slots[idea.category].indexOf(null)).ok)actions.push(`adopt ${idea.id}`);
  }
  if(f.treasury>=35&&state.regions.filter(r=>r.owner===owner).reduce((count,r)=>count+r.buildings.filter(id=>plan.buildings.includes(id)).length+Number(!!r.construction&&plan.buildings.includes(r.construction.buildingId)),0)<(plan.maxProjects??2)){
   const project=plan.buildings.flatMap(id=>state.regions.filter(r=>r.owner===owner).map(r=>({id,region:r.id,check:constructionCheck(state,owner,r.id,id)}))).find(project=>project.check.ok&&f.treasury>=project.check.cost+12);
   if(project&&startConstruction(state,owner,project.region,project.id).ok)actions.push(`build ${project.id} at ${project.region}`);
  }
  tick(state);
  assert.ok(Number.isFinite(state.factions[owner].treasury));
  assert.ok(Number.isFinite(state.factions[owner].food));
  if((month+1)%12===0){const current=state.factions[owner],budget=nationalBudget(state,owner);checkpoints.push({month:month+1,treasury:current.treasury,food:current.food,stability:current.stability,treasuryNet:budget.projectedNet,foodNet:budget.foodNet})}
 }
 const d=state.development[owner],f=state.factions[owner],budget=nationalBudget(state,owner);
 const active=Object.values(d.slots).flat().filter(Boolean),buildings=state.regions.filter(r=>r.owner===owner).flatMap(r=>r.buildings);
 if(route==='parthia'||route==='parthiaWorkshopFirst'){
  assert.ok(active.includes('parthian-arrow-trains'),'both Parthian paths must actually adopt the same doctrine');
  if(duration===36){
   if(route==='parthia')assert.ok(f.treasury>=0&&budget.projectedNet>=0,'the limited home-defense doctrine should no longer create an automatic unpaid deficit');
   else assert.ok(buildings.includes('workshop')&&f.treasury>=0&&budget.projectedNet>=0,'the workshop-first path should fund its doctrine');
  }
 }
 if(route==='parthiaWithdraw'){
  assert.deepEqual({actions:actions.slice(0,3),checkpoint:checkpoints[0]},parthiaBeforeWithdrawal,'both Parthian routes must follow the same opening decisions and reach the same month-12 state');
  assert.equal(actions.filter(action=>action==='withdraw parthian-arrow-trains').length,1,'withdrawal must be issued exactly once');
  assert.ok(d.knownIdeas.includes('parthian-arrow-trains'),'withdrawing a policy must preserve the learned idea');
  assert.ok(!active.includes('parthian-arrow-trains')&&!d.adoption,'withdrawn doctrine must stay inactive after save reloads');
  assert.ok(f.treasury>=0&&f.stability>=40&&budget.projectedNet>=0,'the withdrawal route should recover without an unpaid monthly deficit');
 }
 if(duration===120&&route==='egyptWorkshopFirst'){
  assert.ok(buildings.includes('workshop')&&active.includes('egyptian-multiscript-decrees')&&active.includes('diplomatic-accommodation'),'Egyptian investment must fund the same two active ideas as its policy-first comparison');
  assert.ok(f.treasury>=0&&budget.projectedNet>=0,'Egyptian investment-first policy should remain solvent after ten years');
 }
 if(duration===120&&route==='bosporusWorkshopFirst'){
  assert.ok(buildings.includes('workshop')&&active.includes('bosporan-grain-stewardship'),'Bosporan investment must fund the same active grain policy as its policy-first comparison');
  assert.ok(f.treasury>=0&&budget.projectedNet>=0,'Bosporan investment-first policy should remain solvent after ten years');
 }
 if(route==='parthia')parthiaBeforeWithdrawal={actions:actions.slice(0,3),checkpoint:checkpoints[0]};
 console.log(JSON.stringify({route,owner,duration,seed,actions,knownMaterial:d.knownMaterial,knownIdeas:d.knownIdeas,active,buildings:buildings.filter(id=>plan.buildings.includes(id)),treasury:f.treasury,food:f.food,monthlyTreasury:budget.projectedNet,monthlyFood:budget.foodNet,checkpoints,effects:activeEffects(state,owner)}));
}
