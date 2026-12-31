import {campaignMonthsBetween} from './campaign-calendar.js';
import {officeEffects} from './office-system.js';
import {activeEffects,citizenRegistrationSite,localBuildingEffects,taxReviewExpense,templeGuaranteeExpense,grainStorageCapacity,IDEA_SLOT_ADMIN_UPKEEP} from './development.js?v=20261215u';
import {fleetUpkeepDue,isPortBlockaded,maritimeExchangePriorQuarterRoutes} from './naval.js?v=20261224i';
import {HOME_CULTURE,productiveEstateRegion} from './local-society.js?v=20261213';

// Grand-map estimates for the opening garrisons. Fixed dues end with
// loss of the home site. Two units of net income at normal taxes cover
// legion training but extra recruitment can still put the court in debt.
const HOME_DOMAINS=new Map([
 ['egypt',1],
 ['numidia',3],['mauretania',3],['armenia',3],['parthia',2],['galatia',4],['bosporus',4]
]);
export const WORKSHOP_FULL_RETURN_LIMIT=30;

// A bounded reduction in field expenses after the civil war. Additional
// troops beyond four levy equivalents still cost the full wartime rate.
export function recoveryMonths(s,id,date=s){
 const result=s.civilWarOutcome||s.campaignOutcome;
 if(!s.grandMap||result?.winner!==id||!['caesar','senate'].includes(id)||
    result.loser!==(id==='caesar'?'senate':'caesar')||
    !['settlement','military'].includes(result.kind)||
    s.wars.some(w=>w.includes(id)&&!w.includes('rebels')))return 0;
 const age=campaignMonthsBetween(result.year,result.month,date.year,date.month);
 return age!=null&&age>=0?Math.max(0,48-age):0;
}

export function fieldCosts(troops,months){
 const reduced=months?Math.min(12000,troops):0;
 return {armyUpkeep:(troops-reduced*.65)/1100,troopFood:(troops-reduced*.5)/1200};
}

export function nationalBudget(s,id,openingDate=s){
 const f=s.factions[id],owned=s.regions.filter(r=>r.owner===id),units=s.grandMap?new Set(owned.map(r=>r.macro)).size:owned.length;
 const homeHeld=s.grandMap&&HOME_DOMAINS.has(id)&&owned.some(r=>r.id===id);
 const homeIncome=homeHeld?HOME_DOMAINS.get(id):0;
 const homeFood=homeHeld&&id!=='egypt'?2:0;
 const offices=officeEffects(s,id),effects=id==='rebels'?{}:activeEffects(s,id),buildings=owned.map(r=>localBuildingEffects(r));
 const troops=s.armies.filter(a=>a.owner===id).reduce((n,a)=>n+a.men,0),rate={low:.65,normal:1,high:1.4}[f.tax]||1;
 const tax=owned.reduce((n,r)=>n+r.tax*rate*r.loyalty/100*(s.grandMap?Math.max(.65,Math.min(1.35,r.population/(r.initialPopulation||r.population))):1),0);
 // Each unit of farmed revenue has one visible provincial contract. Never
 // charge every province for the same three-unit national revenue ceiling.
 const taxFarmingCandidates=effects.taxFarming?owned.filter(r=>r.tax>0&&(r.integration??60)>=45).sort((a,b)=>b.tax-a.tax||a.id.localeCompare(b.id)):[];
 const taxFarmingPotential=Math.min(3,Math.ceil(taxFarmingCandidates.length/6));
 const taxFarmingRegionIds=f.tax==='low'?[]:taxFarmingCandidates.slice(0,taxFarmingPotential).map(r=>r.id);
 const taxFarmingIncome=taxFarmingRegionIds.length;
 // The economy closes the month that was just forecast. Other callers
 // quote the next month using the current campaign date.
 const peace=recoveryMonths(s,id,openingDate);
 const {armyUpkeep,troopFood}=fieldCosts(troops,peace),officeIncome=offices.treasury,ideaIncome=(effects.treasury||0)+taxFarmingIncome;
 const workshopCount=owned.filter(r=>r.buildings?.includes('workshop')).length;
 const workshopMarketLoss=Math.max(0,workshopCount-WORKSHOP_FULL_RETURN_LIMIT);
 const buildingIncome=buildings.reduce((n,e)=>n+(e.treasury||0),0)-workshopMarketLoss,buildingUpkeep=buildings.reduce((n,e)=>n+(e.upkeep||0),0),ideaUpkeep=effects.upkeep||0;
 const landNet=Math.round(tax-armyUpkeep)+homeIncome+officeIncome+ideaIncome+buildingIncome-buildingUpkeep-ideaUpkeep;
 const navyUpkeep=(s.naval?.fleets||[]).filter(v=>v.owner===id&&Object.values(v.ships||{}).some(Boolean)).reduce((n,v)=>n+fleetUpkeepDue(v),0);
 const tradeImportPaid=(s.naval?.routes||[]).reduce((sum,route)=>sum+(route.last?.buyer===id&&route.last.seller!==id&&route.last.year===s.year&&route.last.month===s.month?route.last.paid||0:0),0);
 const navalJobs=(s.naval?.jobs||[]).filter(v=>v.owner===id&&v.remaining<=0).length;
 const administrationExpense=Object.values(s.development?.[id]?.slots||{}).reduce((n,slots)=>n+Math.max(0,slots.length-1)*IDEA_SLOT_ADMIN_UPKEEP,0),reviewExpense=id==='rebels'?0:taxReviewExpense(s,id),templeExpense=id==='rebels'?0:templeGuaranteeExpense(s,id);
 const policy=s.religion?.[id],religiousExpense=(policy?.policy==='civic-patronage'||policy?.transition?.policy==='civic-patronage'&&policy.transition.remaining<=1)&&f.treasury>0?1:0;
 const estateFood=effects.estateLabor?Math.min(4,owned.filter(productiveEstateRegion).length):0;
 const tenantFood=effects.tenantShares?Math.min(3,owned.filter(productiveEstateRegion).length):0;
 const seasonalFood=effects.seasonalLabor?Math.min(3,owned.filter(productiveEstateRegion).length):0;
 const bosporanFood=effects.bosporanGrainStewardship?Math.min(2,owned.filter(r=>r.culture==='bosporus'&&r.port&&r.food>=2).length):0;
 const requisitionLoss=owned.reduce((n,r)=>n+(r.foodRequisitionRemaining>0?Math.min(r.food,r.foodRequisitionLoss||0):0),0);
 const granaryFood=owned.reduce((n,r)=>n+Math.max(0,Math.min(grainStorageCapacity(r),Math.floor(Number(r.grainReserve)||0))),0);
 const foodProduction=owned.reduce((n,r)=>n+r.food,0)+estateFood+seasonalFood,regionalFood=units*(peace?1:2),foodConsumption=troopFood+regionalFood;
 const officeFood=offices.food,ideaFood=(effects.food||0)+bosporanFood;
 // The port's food represents coastal provisioning. A warship blockade stops
 // that maritime contribution; inland harvests and other buildings still work.
 const buildingFood=owned.reduce((n,r,i)=>n+(buildings[i].food||0)-(r.buildings?.includes('port')&&isPortBlockaded(s,r.id)?1:0),0);
 const foodNetBeforeCommutation=Math.round(foodProduction-foodConsumption-tenantFood-requisitionLoss)+homeFood+officeFood+ideaFood+buildingFood;
 // Cash replaces a bounded part of the current grain due. It cannot be
 // collected without supportive producing communities or a food surplus.
 const commutableHarvest=owned.filter(r=>r.food>=.5&&r.tax>0&&r.loyalty>=55&&(r.civicSatisfaction??r.loyalty)>=55).reduce((n,r)=>n+r.food,0);
 const grainCommutation=effects.grainCommutation&&f.food>=35?Math.min(3,Math.max(0,foodNetBeforeCommutation),Math.floor(commutableHarvest)):0;
 const foodNet=foodNetBeforeCommutation-grainCommutation;
 const citizenRegistrationManpower=effects.citizenRegistrationManpower&&owned.some(r=>citizenRegistrationSite(r,id))?effects.citizenRegistrationManpower:0;
 const manpowerNet=Math.round(units*170*(s.grandMap?Math.max(.6,Math.min(1.2,owned.reduce((n,r)=>n+(r.civicSatisfaction??60),0)/Math.max(1,owned.length)/60)):1))+(effects.manpower||0)+citizenRegistrationManpower;
 const exchangeStrain=maritimeExchangePriorQuarterRoutes(s,id).length?1:0;
 const consultationStability=effects.consultationStability&&s.month%3===0&&f.stability<80?effects.consultationStability:0;
 const civicEducationStability=effects.civicEducationStability&&s.month%3===0&&f.stability<80?effects.civicEducationStability:0;
 const accommodationStability=effects.accommodationStability&&s.grandMap&&s.month%3===0&&f.stability<80&&HOME_CULTURE[id]&&owned.some(r=>r.culture!==HOME_CULTURE[id]&&(r.integration??60)>=45)?effects.accommodationStability:0;
 return {peace,tax,armyUpkeep,homeIncome,homeFood,officeIncome,ideaIncome,taxFarmingIncome,taxFarmingPotential,taxFarmingRegionIds,buildingIncome,buildingUpkeep,workshopCount,workshopMarketLoss,ideaUpkeep,landNet:landNet+grainCommutation,grainCommutation,navyUpkeep,navalJobs,tradeImportPaid,administrationExpense,reviewExpense,templeExpense,religiousExpense,projectedNet:landNet+grainCommutation-navyUpkeep-navalJobs-administrationExpense-reviewExpense-templeExpense-religiousExpense,foodProduction,troopFood,regionalFood,granaryFood,requisitionLoss,estateFood,seasonalFood,tenantFood,officeFood,ideaFood,buildingFood,foodConsumption,foodNet,manpowerNet,stability:offices.stability+(effects.stability||0)+consultationStability+civicEducationStability+accommodationStability-exchangeStrain+buildings.reduce((n,e)=>n+(e.stability||0),0),legitimacy:buildings.reduce((n,e)=>n+(e.legitimacy||0),0),foodCapacity:100+units*25+buildings.reduce((n,e)=>n+(e.foodCapacity||0),0)};
}
