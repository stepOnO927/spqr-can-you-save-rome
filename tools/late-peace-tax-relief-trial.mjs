import {newGrandGame,tick,upgradeSave,nationalBudget,setTax} from '../engine.js';

const seeds=[29,503,2027];
const months=240;
const rows=[];
for(const seed of seeds)for(const relief of [false,true]){
 let state=newGrandGame('parthia');state.seed=seed;
 const taxChanges=[];
 for(let turn=1;turn<=months;turn++){
  if(relief){
   const owner='senate',f=state.factions[owner];
   const atWar=state.wars.some(war=>war.includes(owner));
   const previous=f.tax;f.tax='low';const lowNet=nationalBudget(state,owner).projectedNet;f.tax=previous;
   if(f.tax==='normal'&&!atWar&&f.treasury>=600&&lowNet>=5){
    setTax(state,owner,'low');taxChanges.push({turn,tax:'low',treasury:f.treasury,lowNet});
   }else if(f.tax==='low'&&(atWar||f.treasury<250||lowNet< -10)){
    setTax(state,owner,'normal');taxChanges.push({turn,tax:'normal',treasury:f.treasury,lowNet});
   }
  }
  tick(state);
  if(turn%24===0)state=upgradeSave(structuredClone(state));
  if(![120,240].includes(turn))continue;
  const owner='senate',f=state.factions[owner],held=state.regions.filter(site=>site.owner===owner);
  const currentTax=f.tax;f.tax='low';const lowNet=nationalBudget(state,owner).projectedNet;f.tax=currentTax;
  rows.push({seed,relief,turn,land:held.length,treasury:f.treasury,food:f.food,stability:f.stability,tax:f.tax,projectedNet:nationalBudget(state,owner).projectedNet,lowTaxNet:lowNet,avgLoyalty:Math.round(held.reduce((sum,site)=>sum+site.loyalty,0)/Math.max(1,held.length)),avgCivic:Math.round(held.reduce((sum,site)=>sum+(site.civicSatisfaction??site.loyalty),0)/Math.max(1,held.length)),workshops:held.filter(site=>site.buildings.includes('workshop')).length,milestones:held.filter(site=>site.buildings.includes('milestone')).length,warCount:state.wars.filter(war=>war.includes(owner)).length,taxChanges:taxChanges.length,latestTaxChange:taxChanges.at(-1)||null});
 }
}
for(const row of rows)console.log(JSON.stringify(row));
