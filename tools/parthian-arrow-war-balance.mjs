// Normal-resource, same-seed policy contrast. The player declares one war but
// issues no land orders; the result measures a passive defense, not win rates.
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,diplomacy,researchInnovation,adoptIdea,nationalBudget} from '../engine.js';
import {IDEAS,researchTerms,ideaAdoptionPlan} from '../development.js';

const seeds=(process.env.SPQR_PARTHIAN_SEEDS||'101,503,2027').split(',').map(Number);
assert.ok(seeds.length&&seeds.every(Number.isInteger));
for(const seed of seeds)for(const plan of ['none','arrow','frontier']){
 let state=newGrandGame('parthia');state.seed=seed;
 const id=plan==='arrow'?'parthian-arrow-trains':plan==='frontier'?'frontier-defense':null;
 const paid={research:0,adoption:0};let eliminatedAt=null;
 if(id){
  const quote=researchTerms(state,'parthia','idea',id),before=state.factions.parthia.treasury;
  assert.equal(researchInnovation(state,'parthia','idea',id).ok,true);
  paid.research=before-state.factions.parthia.treasury;assert.equal(paid.research,quote.cost);
 }
 for(let month=1;month<=120;month++){
  if(id&&month===(plan==='arrow'?5:4)){
   const idea=IDEAS.find(item=>item.id===id),quote=ideaAdoptionPlan(state,'parthia',id,0),before=state.factions.parthia.treasury;
   assert.equal(idea.category,'military');assert.equal(quote.ok,true);
   assert.equal(adoptIdea(state,'parthia',id,0).ok,true);
   paid.adoption=before-state.factions.parthia.treasury;assert.equal(paid.adoption,quote.cost);
  }
  if(month===7)assert.equal(diplomacy(state,'parthia','armenia','war'),true);
  tick(state);
  if(month%24===0)state=upgradeSave(JSON.parse(JSON.stringify(state)));
  if(eliminatedAt===null&&!state.regions.some(region=>region.owner==='parthia'))eliminatedAt=month;
 }
 const battles=state.battles.filter(b=>[b.attacker.owner,b.defender.owner].includes('parthia'));
 console.log(JSON.stringify({seed,plan,paid,eliminatedAt,territories:state.regions.filter(r=>r.owner==='parthia').length,treasury:state.factions.parthia.treasury,budget:nationalBudget(state,'parthia').projectedNet,battles:battles.length,arrowBattles:battles.filter(b=>b.arrowTrainFactor>0).length,active:!!id&&state.development.parthia.slots.military.includes(id)}));
}
