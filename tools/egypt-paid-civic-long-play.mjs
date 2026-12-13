import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,nationalBudget,researchInnovation,adoptIdea,constructionCheck,startConstruction,setReligiousPolicy} from '../engine.js';
import {ideaAdoptionPlan,researchTerms} from '../development.js';

// An Egyptian player route with paid projects and recurring obligations. The
// comparator receives the same seed and opening state but no player orders;
// later AI decisions can diverge as each campaign develops.
const seeds=(process.env.SPQR_EGYPT_CIVIC_SEEDS||'101,503,2027').split(',').map(Number);
const months=Number(process.env.SPQR_EGYPT_CIVIC_MONTHS||120);
assert.ok(seeds.length&&seeds.every(Number.isSafeInteger)&&months>=120&&months<=240);
const ideas=['egyptian-multiscript-decrees','egyptian-temple-revenues'];
const snapshot=s=>{const regions=s.regions.filter(r=>r.owner==='egypt');return {date:[s.year,s.month],treasury:s.factions.egypt.treasury,food:s.factions.egypt.food,stability:s.factions.egypt.stability,legitimacy:s.factions.egypt.legitimacy,holdings:regions.length,workshops:regions.filter(r=>r.buildings.includes('workshop')).length,ideas:Object.values(s.development.egypt.slots).flat().filter(Boolean),rites:s.religion.egypt.policy,budget:nationalBudget(s,'egypt').projectedNet,meanSatisfaction:Math.round(regions.reduce((sum,r)=>sum+r.civicSatisfaction,0)/regions.length),meanPriestInfluence:Math.round(regions.reduce((sum,r)=>sum+(r.priesthood?.influence||0),0)/regions.length),wars:s.wars.filter(w=>w.includes('egypt')).length}};
for(const seed of seeds){
 let player=newGrandGame('egypt'),baseline=newGrandGame('egypt');
 player.seed=baseline.seed=seed;
 const orders=[],checkpoints=[];
 for(let month=0;month<months;month++){
  const f=player.factions.egypt,d=player.development.egypt;
  const pay=(kind,id,result,before)=>{if(result.ok){orders.push({month,kind,id,cost:before-f.treasury});return true}return false};
  if(!d.knownMaterial.includes('craft-workshops')&&!d.research){
   const quote=researchTerms(player,'egypt','material','craft-workshops');
   if(f.treasury>=quote.cost+10){const before=f.treasury;pay('research material','craft-workshops',researchInnovation(player,'egypt','material','craft-workshops'),before)}
  }
  if(d.knownMaterial.includes('craft-workshops')){
   const sites=player.regions.filter(r=>r.owner==='egypt'&&!r.buildings.includes('workshop')&&r.construction?.buildingId!=='workshop');
   const built=player.regions.filter(r=>r.owner==='egypt'&&(r.buildings.includes('workshop')||r.construction?.buildingId==='workshop')).length;
   if(built<2)for(const site of sites){
    const quote=constructionCheck(player,'egypt',site.id,'workshop');
    if(quote.ok&&f.treasury>=quote.cost+10){const before=f.treasury;pay('construct','workshop '+site.id,startConstruction(player,'egypt',site.id,'workshop'),before);break}
   }
  }
  const next=ideas.find(id=>!d.knownIdeas.includes(id));
  if(next&&!d.research&&player.regions.filter(r=>r.owner==='egypt'&&(r.buildings.includes('workshop')||r.construction?.buildingId==='workshop')).length>=2){
   const quote=researchTerms(player,'egypt','idea',next);
   if(f.treasury>=quote.cost+20){const before=f.treasury;pay('research idea',next,researchInnovation(player,'egypt','idea',next),before)}
  }
  if(!d.adoption)for(const id of ideas){
   if(!d.knownIdeas.includes(id)||Object.values(d.slots).flat().includes(id))continue;
   const category=id==='egyptian-temple-revenues'?'culture':'government',quote=ideaAdoptionPlan(player,'egypt',id,0);
   if(quote.ok&&f.treasury>=quote.cost+20){const before=f.treasury;pay('adopt',id,adoptIdea(player,'egypt',id,0),before)}
   break;
  }
  if(month>=24&&player.religion.egypt.policy==='customary'&&!player.religion.egypt.transition&&f.treasury>=45){const before=f.treasury;pay('religion','civic-patronage',setReligiousPolicy(player,'egypt','civic-patronage'),before)}
  tick(player);tick(baseline);
  assert.equal(player.regions.length,121);
  assert.ok(Object.values(player.factions).every(c=>[c.treasury,c.food,c.stability,c.legitimacy].every(Number.isFinite)));
  if((month+1)%24===0){
   const before=snapshot(player),runId=player.legacyRunId;
   player=upgradeSave(structuredClone(player));
   assert.deepEqual(snapshot(player),before,`${seed}/${month+1}: save reload changed paid development`);
   assert.equal(player.legacyRunId,runId);
   baseline=upgradeSave(structuredClone(baseline));
   checkpoints.push({month:month+1,player:snapshot(player),baseline:snapshot(baseline)});
  }
 }
 const final=snapshot(player),without=snapshot(baseline);
 assert.equal(orders.length,8,`${seed}: every paid decision must remain available`);
 assert.equal(final.workshops,2);
 assert.deepEqual(final.ideas,ideas);
 assert.equal(final.rites,'civic-patronage');
 assert.ok(final.legitimacy>without.legitimacy);
 assert.ok(final.treasury<without.treasury);
 console.log(JSON.stringify({seed,orders,checkpoints}));
}
