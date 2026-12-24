import {advanceObservedMonth,observationEnd} from './observed-month.mjs';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,nationalBudget} from '../engine.js';

const seeds=(process.env.SPQR_DEVELOPMENT_SEEDS||'101,503,2027').split(',').map(Number);
const months=Number(process.env.SPQR_DEVELOPMENT_MONTHS||360);
assert.ok(seeds.length&&seeds.every(Number.isFinite)&&Number.isInteger(months)&&months>=120&&months<=360);
const courts=['caesar','senate','egypt','numidia','mauretania','armenia','galatia','bosporus'];
for(const seed of seeds){
 let state=newGrandGame('parthia');state.seed=seed;
 const everAtWar=new Set(),everRomanBase=new Set(),snapshots=[];
 let elapsed=0;
 for(let month=1;month<=months;month++){
  if(!advanceObservedMonth(state))break;
  elapsed++;
  for(const [a,b] of state.wars){everAtWar.add(a);everAtWar.add(b)}
  for(const region of state.regions)if(region.culture==='roman-local'&&(region.civicSatisfaction??region.loyalty??0)>=45)everRomanBase.add(region.owner);
  if(month%24===0)state=upgradeSave(structuredClone(state));
  if(month%120===0||month===months||state.achievementState?.finalized){
   snapshots.push({month,courts:courts.map(id=>{
    const faction=state.factions[id],d=state.development[id],holdings=state.regions.filter(r=>r.owner===id).length;
    const active=Object.values(d.slots).flat().filter(Boolean);
    const buildings=state.regions.filter(r=>r.owner===id).reduce((sum,r)=>sum+r.buildings.length,0);
    if(!['caesar','senate'].includes(id)&&active.includes('senatorial-consultation'))assert.ok(everRomanBase.has(id),`${seed}: ${id} adopted a Roman institution without a Roman civic base`);
    return {id,holdings,wars:state.wars.filter(w=>w.includes(id)).length,everAtWar:everAtWar.has(id),everRomanBase:everRomanBase.has(id),treasury:faction.treasury,stability:faction.stability,budget:nationalBudget(state,id).projectedNet,material:d.knownMaterial.length,ideas:d.knownIdeas.length,active:active.length,activeIds:active,buildings,research:d.research?.id||null,adoption:d.adoption?.ideaId||null};
   })});
  }
 }
 const compact=process.env.SPQR_DEVELOPMENT_COMPACT==='1';
 console.log(JSON.stringify(compact?{seed,...observationEnd(state,months,elapsed),month:elapsed,courts:snapshots.at(-1).courts.map(({id,holdings,treasury,stability,budget,buildings})=>({id,holdings,treasury,stability,budget,buildings}))}:{seed,...observationEnd(state,months,elapsed),snapshots}));
}
