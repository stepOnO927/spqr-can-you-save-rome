// Compare normal-resource AI futures with and without the optional Narbo sea edge.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {GRAND_ROUTES} from '../grand-map-data.js';

const edge=GRAND_ROUTES.find(route=>route[2]==='sea'&&route.slice(0,2).includes('narbo')&&route.slice(0,2).includes('t044'));
assert.ok(edge);
const index=GRAND_ROUTES.indexOf(edge),months=120,seeds=[29,503,2027];
function run(seed,withEdge){
 if(!withEdge)GRAND_ROUTES.splice(index,1);
 try{
  let state=newGrandGame('parthia');state.seed=seed;
  const monthHashes=[],voyages=[];
  for(let month=1;month<=months;month++){
   tick(state);
   for(const army of state.armies)if(army.region==='narbo'&&army.move?.sea&&army.move.to==='t044')voyages.push({month,owner:army.owner,army:army.id,men:army.men});
   if(month%24===0)state=upgradeSave(structuredClone(state));
   const comparable={...state};delete comparable.legacyRunId;
   monthHashes.push(createHash('sha256').update(JSON.stringify(comparable)).digest('hex'));
  }
  return {land:{caesar:state.regions.filter(r=>r.owner==='caesar').length,senate:state.regions.filter(r=>r.owner==='senate').length},treasury:{caesar:state.factions.caesar.treasury,senate:state.factions.senate.treasury},navalBattles:state.naval.reports.filter(r=>r.kind==='battle').length,voyages,monthHashes};
 }finally{if(!withEdge)GRAND_ROUTES.splice(index,0,edge)}
}
const result=seeds.map(seed=>({seed,without:run(seed,false),with:run(seed,true)}));
for(const item of result){item.firstChangedMonth=item.without.monthHashes.findIndex((hash,i)=>hash!==item.with.monthHashes[i])+1;delete item.without.monthHashes;delete item.with.monthHashes}
console.log(JSON.stringify({months,seeds,result},null,2));
