import {recoveryMonths,fieldCosts} from './national-budget.js?v=20261215b';
import {localBuildingEffects,policyEffects} from './development.js?v=20261224a';

export function recruitmentQuote(s,regionId,owner=s.player){
  const r=s.regions.find(site=>site.id===regionId),f=s.factions?.[owner];
  if(!r||r.owner!==owner)return {ok:false,reason:'territory'};
  if(!f)return {ok:false,reason:'faction'};
  const local=localBuildingEffects(r),effects=policyEffects(s.development?.[owner]?.slots);
  const civicExercise=r.terrain==='urban'&&(r.integration??(s.grandMap?55:65))>=65?effects.civicExercise||0:0;
  const galatianMuster=r.culture==='galatia'&&(r.integration??60)>=45&&(r.civicSatisfaction??r.loyalty??0)>=45?effects.galatianMuster||0:0;
  const training={base:58,local:local.recruitMorale||0,national:effects.recruitMorale||0,civicExercise,galatianMuster};
  const morale=Math.min(100,Object.values(training).reduce((sum,value)=>sum+value,0));
  const cost=Math.max(12,24-(local.recruitCost||0));
  const months=recoveryMonths(s,owner);
  const troops=months?s.armies.filter(a=>a.owner===owner).reduce((n,a)=>n+a.men,0):0;
  const current=fieldCosts(troops,months),next=fieldCosts(troops+3000,months);
  const reason=f.treasury<cost?'treasury':f.manpower<3000?'manpower':f.food<6?'food':null;
  return {ok:reason===null,reason,cost,manpower:3000,food:6,men:3000,morale,training,loyalty:Math.min(3,r.loyalty),monthlyTreasury:next.armyUpkeep-current.armyUpkeep,monthlyFood:next.troopFood-current.troopFood};
}

// The cheapest completed site is enough for a last levy. All sites share
// national food and manpower requirements. Research alone changes no price.
export function replacementLevy(s,owner){
 let best=null;
 for(const r of s.regions){
  if(r.owner!==owner)continue;
  const quote=recruitmentQuote(s,r.id,owner);
  if(!best||quote.cost<best.cost)best={...quote,regionId:r.id};
  if(best.ok)break;
 }
 return best;
}
