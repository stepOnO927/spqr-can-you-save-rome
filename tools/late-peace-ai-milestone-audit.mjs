import {newGrandGame,tick,upgradeSave,nationalBudget} from '../engine.js';

for(const seed of [29,503,2027]){
 let state=newGrandGame('parthia');state.seed=seed;
 for(let month=1;month<=240;month++){
  tick(state);
  if(month%24===0)state=upgradeSave(structuredClone(state));
  if(month!==120&&month!==240)continue;
  const senate=state.factions.senate;
  const land=state.regions.filter(site=>site.owner==='senate');
  const count=id=>land.filter(site=>site.buildings.includes(id)).length;
  console.log(JSON.stringify({seed,month,land:land.length,treasury:senate.treasury,food:senate.food,stability:senate.stability,net:nationalBudget(state,'senate').projectedNet,workshops:count('workshop'),milestones:count('milestone'),roads:count('road')}));
 }
}
