// Diagnose long peace construction and cash pacing without player orders.
import {newGrandGame,tick,upgradeSave,nationalBudget} from '../engine.js';

const seed=Number(process.env.SPQR_PEACE_SEED||29);
let state=newGrandGame('parthia');state.seed=seed;
const records=[];
for(let month=1;month<=360;month++){
 tick(state);
 if(month%24===0)state=upgradeSave(structuredClone(state));
 if(month%60!==0)continue;
 records.push({month,courts:['caesar','senate','egypt'].map(id=>{
  const land=state.regions.filter(region=>region.owner===id),buildings={};
  for(const site of land)for(const building of site.buildings)buildings[building]=(buildings[building]||0)+1;
  const budget=nationalBudget(state,id),faction=state.factions[id];
  return {id,land:land.length,treasury:faction.treasury,food:faction.food,stability:faction.stability,budget,buildings};
 })});
}
console.log(JSON.stringify({seed,records}));
