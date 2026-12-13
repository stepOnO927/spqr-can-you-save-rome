// Match normal-resource AI futures with and without the new sea edge.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {newGrandGame,tick,upgradeSave} from '../engine.js';
// Match the exact module instance used by engine.js and grand-operations.js.
import {GRAND_ROUTES} from '../grand-map-data.js?v=20261213';

const edge=GRAND_ROUTES.find(route=>route[2]==='sea'&&route.slice(0,2).includes('t091')&&route.slice(0,2).includes('t112'));
assert.ok(edge);
const initialIndex=GRAND_ROUTES.indexOf(edge),months=120,seeds=[29,503,2027];
function run(seed,withPelusium){
 if(!withPelusium)GRAND_ROUTES.splice(initialIndex,1);
 try{
  let state=newGrandGame('parthia');state.seed=seed;
  for(let month=1;month<=months;month++){
   tick(state);
   if(month%24===0)state=upgradeSave(structuredClone(state));
  }
  // Each new campaign gets a random museum identity unrelated to simulation.
  // Exclude it before comparing the matched futures.
  const comparable={...state};delete comparable.legacyRunId;
  const hash=createHash('sha256').update(JSON.stringify(comparable)).digest('hex');
  return {hash,senateLand:state.regions.filter(r=>r.owner==='senate').length,caesarLand:state.regions.filter(r=>r.owner==='caesar').length,egyptLand:state.regions.filter(r=>r.owner==='egypt').length,navalBattles:state.naval.reports.filter(r=>r.kind==='battle').length,egyptTreasury:state.factions.egypt.treasury};
 }finally{if(!withPelusium)GRAND_ROUTES.splice(initialIndex,0,edge)}
}
const result=seeds.map(seed=>({seed,without:run(seed,false),with:run(seed,true)}));
const changed=result.filter(item=>item.without.hash!==item.with.hash).map(item=>item.seed);
const summary={months,seeds,changed,result};
if(process.env.SPQR_PELUSIUM_OUTPUT)writeFileSync(process.env.SPQR_PELUSIUM_OUTPUT,JSON.stringify(summary,null,2));
console.log(JSON.stringify(summary,null,2));
