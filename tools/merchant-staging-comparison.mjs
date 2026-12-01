import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {orderFleet,portZone} from '../naval.js';

// Same-seed trade comparison. The trial deliberately stages one idle Senate
// merchant after its home contracts report no demand in the current month.
const seeds=(process.env.SPQR_STAGING_SEEDS||'101,503,2027').split(',').map(Number);
const months=Number(process.env.SPQR_STAGING_MONTHS||120);
for(const seed of seeds){
 const run=trial=>{
  let state=newGrandGame('parthia');state.seed=seed;
  const deliveries={},seen=new Set();let moved=null;
  for(let month=1;month<=months;month++){
   tick(state);
   for(const route of state.naval.routes){
    const delivered=route.lastDelivered,key=delivered&&`${route.id}:${delivered.year}:${delivered.month}`;
    if(key&&delivered.year===state.year&&delivered.month===state.month&&!seen.has(key)){
     seen.add(key);deliveries[route.id]=(deliveries[route.id]||0)+1;
    }
   }
   if(trial&&!moved&&month>=24){
    const route=state.naval.routes.find(item=>item.id==='aegean-textiles');
    const fleet=state.naval.fleets.find(item=>item.id==='market-africa');
    const home=state.naval.routes.filter(item=>portZone(item.from)===fleet?.zone&&[state.regions.find(r=>r.id===item.from)?.owner,state.regions.find(r=>r.id===item.to)?.owner].includes('senate'));
    if(route?.last?.reason==='merchant'&&route.last.year===state.year&&route.last.month===state.month&&fleet?.port&&!fleet.order&&!fleet.reserve&&home.length&&home.every(item=>item.last?.year===state.year&&item.last.month===state.month&&item.last.reason==='stocked')){
     const from=fleet.port,result=orderFleet(state,'senate',fleet.id,'freight',route.id);
     if(result.ok)moved={month,from,route:route.id,travelMonths:result.months};
    }
   }
   if(month%24===0)state=upgradeSave(structuredClone(state));
  }
  return {seed,trial,moved,deliveries,senateTreasury:state.factions.senate.treasury,africaFleet:{port:state.naval.fleets.find(f=>f.id==='market-africa')?.port,zone:state.naval.fleets.find(f=>f.id==='market-africa')?.zone,order:state.naval.fleets.find(f=>f.id==='market-africa')?.order?.kind||null}};
 };
 console.log(JSON.stringify({control:run(false),trial:run(true)}));
}
