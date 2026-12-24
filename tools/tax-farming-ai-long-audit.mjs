import {advanceObservedMonth,observationEnd} from './observed-month.mjs';
// Observe contract eligibility and AI adoption across long, changing wars.
import assert from 'node:assert/strict';
import {newGrandGame,nationalBudget} from '../engine.js';

const seeds=Number(process.argv.find(arg=>arg.startsWith('--seeds='))?.slice(8)??4);
const months=Number(process.argv.find(arg=>arg.startsWith('--months='))?.slice(9)??120);
assert.ok(Number.isInteger(seeds)&&seeds>=1&&seeds<=12);
assert.ok(Number.isInteger(months)&&months>=36&&months<=240);
const results=[];
for(let sample=1;sample<=seeds;sample++){
 const state=newGrandGame('egypt');
 state.seed=(Math.imul(sample,2654435761)>>>0)||1;
 const activeMonths=new Map(),assigned=new Map(),lowTaxPauses=new Map();
 let elapsed=0;
 for(let turn=0;turn<months;turn++){
  if(!advanceObservedMonth(state))break;
  elapsed++;
  for(const [id,faction] of Object.entries(state.factions)){
   if(id==='egypt'||id==='rebels')continue;
   const budget=nationalBudget(state,id),slots=Object.values(state.development?.[id]?.slots||{}).flat();
   if(!slots.includes('tax-farming'))continue;
   activeMonths.set(id,(activeMonths.get(id)||0)+1);
   const contracts=budget.taxFarmingRegionIds;
   assert.equal(contracts.length,budget.taxFarmingIncome);
   assert.equal(new Set(contracts).size,contracts.length);
   assert.ok(contracts.length<=3);
   if(faction.tax==='low'){
    assert.deepEqual(contracts,[]);
    lowTaxPauses.set(id,(lowTaxPauses.get(id)||0)+1);
   }
   for(const contractId of contracts){
    const site=state.regions.find(r=>r.id===contractId);
    assert.ok(site&&site.owner===id&&site.tax>0&&(site.integration??60)>=45);
    const key=`${id}:${contractId}`;
    assigned.set(key,(assigned.get(key)||0)+1);
   }
  }
 }
 const courts=[...activeMonths].map(([id,active])=>({id,activeMonths:active,lowTaxPausedMonths:lowTaxPauses.get(id)||0,contractRegions:[...assigned].filter(([key])=>key.startsWith(id+':')).map(([key,count])=>({id:key.slice(id.length+1),months:count})).sort((a,b)=>b.months-a.months),treasury:state.factions[id].treasury,stability:state.factions[id].stability,warAtEnd:state.wars.some(w=>w.includes(id))}));
 const row={sample,months:elapsed,...observationEnd(state,months,elapsed),courts};
 results.push(row);
 console.log(JSON.stringify(row));
}
console.log(JSON.stringify({seeds,requestedMonths:months,observedMonths:results.reduce((n,row)=>n+row.months,0),adoptingCourts:results.reduce((sum,row)=>sum+row.courts.length,0),activeCourtMonths:results.flatMap(row=>row.courts).reduce((sum,row)=>sum+row.activeMonths,0)}));
