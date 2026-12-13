// Locate the first ordinary-resource state difference caused by the new sea edge.
import {newGrandGame,tick} from '../engine.js';
import {GRAND_ROUTES} from '../grand-map-data.js?v=20261213';

const edge=GRAND_ROUTES.find(r=>r[2]==='sea'&&r.slice(0,2).includes('t046')&&r.slice(0,2).includes('t060'));
const index=GRAND_ROUTES.indexOf(edge);
function run(seed,withEdge){
 if(!withEdge)GRAND_ROUTES.splice(index,1);
 try{
  const state=newGrandGame('parthia');state.seed=seed;
  const history=[];
  for(let month=1;month<=40;month++){tick(state);history.push(structuredClone(state))}
  return history;
 }finally{if(!withEdge)GRAND_ROUTES.splice(index,0,edge)}
}
for(const seed of [29,2027]){
 const a=run(seed,false),b=run(seed,true),first=a.findIndex((state,i)=>{
  delete state.legacyRunId;delete b[i].legacyRunId;
  return JSON.stringify(state)!==JSON.stringify(b[i]);
 });
 if(first<0){console.log(JSON.stringify({seed,firstChangedMonth:null}));continue}
 const before=a[first],after=b[first];
 const changed=Object.keys(before).filter(key=>JSON.stringify(before[key])!==JSON.stringify(after[key]));
 const armyDiff=after.armies.filter((army,i)=>JSON.stringify(army)!==JSON.stringify(before.armies[i])).map(army=>({id:army.id,without:before.armies.find(x=>x.id===army.id),with:army}));
 const fleetDiff=after.naval.fleets.filter((fleet,i)=>JSON.stringify(fleet)!==JSON.stringify(before.naval.fleets[i])).map(fleet=>({id:fleet.id,without:before.naval.fleets.find(x=>x.id===fleet.id),with:fleet}));
 console.log(JSON.stringify({seed,firstChangedMonth:first+1,changed,armyDiff,fleetDiff,territoryDiff:after.regions.filter((r,i)=>r.owner!==before.regions[i].owner).map(r=>r.id)},null,2));
}
