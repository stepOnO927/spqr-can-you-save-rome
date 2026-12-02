import {newGrandGame,tick,upgradeSave,nationalBudget} from '../engine.js';

// Diagnostic only: a non-commanding observer lets both Roman AI courts act.
// Save upgrades every two years include the same migration path used by play.
const count=Number(process.argv.find(arg=>arg.startsWith('--count='))?.slice(8)??15);
if(!Number.isInteger(count)||count<1||count>15)throw new Error('Use --count=1..15');
const seeds=[29,503,2027,...Array.from({length:12},(_,i)=>Math.imul(i+1,0x9e3779b1)>>>0)].slice(0,count);
for(const seed of seeds){
 let state=newGrandGame('parthia');state.seed=seed;
 const result={seed,turns:[]};
 for(let month=1;month<=240;month++){
  tick(state);
  if(month%24===0)state=upgradeSave(JSON.parse(JSON.stringify(state)));
  if(month%60!==0)continue;
  const senate=state.factions.senate,budget=nationalBudget(state,'senate'),land=state.regions.filter(r=>r.owner==='senate');
  result.turns.push({month,treasury:senate.treasury,net:budget.projectedNet,land:land.length,food:senate.food,stability:senate.stability,workshops:land.filter(r=>r.buildings.includes('workshop')).length,milestones:land.filter(r=>r.buildings.includes('milestone')).length,army:Math.round(state.armies.filter(a=>a.owner==='senate').reduce((n,a)=>n+a.men,0)/1000),tax:Math.round(budget.tax),armyUpkeep:Math.round(budget.armyUpkeep),buildingIncome:budget.buildingIncome,buildingUpkeep:budget.buildingUpkeep,navyUpkeep:budget.navyUpkeep,wars:state.wars.filter(w=>w.includes('senate')).map(w=>w.find(x=>x!=='senate')),outcome:state.civilWarOutcome?.winner||null});
 }
 console.log(JSON.stringify(result));
}
