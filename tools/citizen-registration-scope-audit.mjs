// Paired ordinary-resource Senate futures; no player orders are issued.
// This is a scope probe, not a claim that any one idea is balanced.
import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {nationalBudget} from '../national-budget.js';

const result=[];
for(const seed of [101,503,2027]){
 let active=newGrandGame('senate');active.seed=seed;
 active.development.senate.knownIdeas.push('citizen-registration');
 active.development.senate.slots.government[0]='citizen-registration';
 let control=upgradeSave(structuredClone(active));
 control.development.senate.slots.government[0]=null;
 const sample=(state)=>{
  const owned=state.regions.filter(r=>r.owner==='senate');
  const italian=owned.filter(r=>['roma','italiaN','italiaS'].includes(r.macro||r.id));
  const outside=owned.filter(r=>!['roma','italiaN','italiaS'].includes(r.macro||r.id));
  const mean=rows=>rows.length?Math.round(rows.reduce((n,r)=>n+r.loyalty,0)/rows.length):null;
  return {regions:owned.length,italian:italian.length,outside:outside.length,italianLoyalty:mean(italian),outsideLoyalty:mean(outside),treasury:state.factions.senate.treasury,manpower:state.factions.senate.manpower,projectedNet:nationalBudget(state,'senate').projectedNet};
 };
 const checkpoints=[{month:0,active:sample(active),control:sample(control)}];
 for(let month=1;month<=120;month++){
  tick(active);tick(control);
  if(month%24===0){active=upgradeSave(structuredClone(active));control=upgradeSave(structuredClone(control))}
  if([3,12,36,120].includes(month))checkpoints.push({month,active:sample(active),control:sample(control)});
 }
 result.push({seed,checkpoints});
}
console.log(JSON.stringify(result,null,2));
