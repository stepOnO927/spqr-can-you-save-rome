import {newGrandGame,tick,upgradeSave,nationalBudget} from '../engine.js';
import {BUILDINGS,constructionCheck} from '../development.js';

// Inspect actual late-campaign courts before changing AI spending policy.
const seeds=process.argv.some(arg=>arg==='--seed=2027')?[2027]:[29,2027];
for(const seed of seeds){
 let state=newGrandGame('parthia');state.seed=seed;
 for(let month=1;month<=240;month++){
  tick(state);
  if(month%24===0)state=upgradeSave(structuredClone(state));
 }
 const owner='senate',f=state.factions[owner],sites=state.regions.filter(r=>r.owner===owner),budget=nationalBudget(state,owner);
 const opportunities=BUILDINGS.map(building=>{
  const eligible=sites.filter(site=>constructionCheck(state,owner,site.id,building.id).ok);
  return {building:building.id,eligible:eligible.length,cost:eligible.length?constructionCheck(state,owner,eligible[0].id,building.id).cost:null,monthlyNet:(building.effects.treasury||0)-building.upkeep};
 }).filter(entry=>entry.eligible).sort((a,b)=>a.monthlyNet-b.monthlyNet||a.building.localeCompare(b.building));
 const average=key=>Math.round(sites.reduce((sum,site)=>sum+(site[key]??site.loyalty),0)/Math.max(1,sites.length));
 const lowCivicSites=sites.filter(site=>(site.civicSatisfaction??site.loyalty)<55);
 const lowCivicActionable=lowCivicSites.filter(site=>BUILDINGS.some(building=>(building.effects.loyalty||0)>0&&constructionCheck(state,owner,site.id,building.id).ok));
 const construction=sites.filter(site=>site.construction).map(site=>({site:site.id,building:site.construction.buildingId}));
 console.log(JSON.stringify({seed,owner,land:sites.length,treasury:f.treasury,monthlyNet:budget.projectedNet,stability:f.stability,legitimacy:f.legitimacy,avgLoyalty:average('loyalty'),avgCivic:average('civicSatisfaction'),lowLoyalty:sites.filter(site=>site.loyalty<55).length,lowCivic:lowCivicSites.length,lowCivicActionable:lowCivicActionable.length,construction,opportunities}));
}
