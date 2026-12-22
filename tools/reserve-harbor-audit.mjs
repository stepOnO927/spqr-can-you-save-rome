// Use the ordinary Roman AI budgets and orders. The observer gives no orders.
import {newGrandGame,tick,upgradeSave,nationalBudget,armySupply} from '../engine.js';
const seeds=(process.env.SPQR_SEEDS||'29,503,2027').split(',').map(Number);
for(const seed of seeds){
 let s=newGrandGame('parthia');s.seed=seed;
 const fleet=()=>s.naval.fleets.find(f=>f.id==='caesar-adriatic');
 const opening=[],history=[];
 let trough=Infinity,debt=0,reserveMonths=0;
 for(let i=1;i<=180;i++){
  tick(s);
  if(i%24===0)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const f=fleet(),c=s.factions.caesar;
  reserveMonths+=s.naval.fleets.filter(x=>x.owner==='senate'&&x.reserve).length;
  trough=Math.min(trough,c.treasury);
  if(c.treasury<0)debt++;
  if(i<=18)opening.push([i,c.treasury,f?.port||f?.zone,f?.reserve?'reserve':f?.order?.kind,f?.order?.targetPort]);
  if(i%60===0){
   const stats=id=>{
    const owned=s.regions.filter(r=>r.owner===id),b=nationalBudget(s,id);
    const stores=owned.filter(r=>r.port&&r.grainReserve>0).map(r=>({site:r.id,stock:r.grainReserve,supply:armySupply(s,{owner:id,region:r.id}),guard:s.armies.filter(a=>a.region===r.id&&a.owner===id&&!a.move).reduce((n,a)=>n+a.men,0)}));
    return {stores,cash:s.factions[id].treasury,net:b.projectedNet,tax:b.tax,army:b.armyUpkeep,navy:b.navyUpkeep,sites:owned.length,buildings:owned.flatMap(r=>r.buildings).length,stability:s.factions[id].stability,men:s.armies.filter(a=>a.owner===id).reduce((n,a)=>n+a.men,0)};
   };
   history.push({month:i,reserveMonths,caesar:stats('caesar'),senate:stats('senate'),trough,debt});
  }
 }
 console.log(JSON.stringify({seed,opening,history}));
}
