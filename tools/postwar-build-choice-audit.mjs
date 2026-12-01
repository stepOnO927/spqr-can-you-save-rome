// Three player-visible development choices after a real, unfinalized victory.
// No campaign treasury, ideas, buildings or Laurel rewards are injected.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {tick,upgradeSave,nationalBudget,researchInnovation,constructionCheck,startConstruction,purchaseMaterials} from '../engine.js';

const source=upgradeSave(JSON.parse(await readFile(resolve(import.meta.dirname,'../outputs/senate-active-browser/postwar-unfinalized.json'),'utf8')));
assert.equal(source.player,'senate');
assert.equal(source.campaignOutcome?.winner,'senate');
assert.equal(source.achievementState.finalized,false);
const choices={reserve:null,workshops:'workshop',granaries:'granary'};
const reports=[];
for(const [policy,building] of Object.entries(choices)){
 let state=upgradeSave(structuredClone(source));
 const orders=[],snapshots=[];
 const summary=month=>{
  const sites=state.regions.filter(site=>site.owner==='senate'),f=state.factions.senate,budget=nationalBudget(state,'senate');
  return {month,year:state.year,calendarMonth:state.month,territories:sites.length,treasury:f.treasury,food:f.food,foodCapacity:budget.foodCapacity,treasuryNet:budget.projectedNet,foodNet:budget.foodNet,stability:f.stability,meanLoyalty:Math.round(sites.reduce((sum,site)=>sum+site.loyalty,0)/Math.max(1,sites.length)),workshops:sites.filter(site=>site.buildings.includes('workshop')).length,granaries:sites.filter(site=>site.buildings.includes('granary')).length,warCount:state.wars.filter(war=>war.includes('senate')).length};
 };
 snapshots.push(summary(0));
 for(let month=1;month<=360;month++){
  if(policy==='workshops'&&!state.development.senate.knownMaterial.includes('craft-workshops')&&!state.development.senate.research&&state.factions.senate.treasury>=70){
   const result=researchInnovation(state,'senate','material','craft-workshops');
   if(result.ok)orders.push({month,kind:'research',id:'craft-workshops',cost:result.cost});
  }
  if(building&&(!['workshop'].includes(building)||state.development.senate.knownMaterial.includes('craft-workshops'))){
   const own=state.regions.filter(site=>site.owner==='senate');
   const started=own.filter(site=>site.buildings.includes(building)||site.construction?.buildingId===building).length;
   const budget=nationalBudget(state,'senate');
   if(started<20&&state.factions.senate.treasury>=100&&budget.projectedNet>=0){
    const needs=building==='granary'?{stone:1,timber:2}:{timber:2};
    for(const [kind,amount] of Object.entries(needs))if(state.development.senate.materials[kind]<amount){
     const bought=purchaseMaterials(state,'senate',kind,20);
     if(bought.ok)orders.push({month,kind:'materials',id:kind,cost:bought.cost});
    }
    const candidates=own.filter(site=>site.loyalty>=50).sort((a,b)=>b.tax-a.tax||a.id.localeCompare(b.id));
    const site=candidates.find(site=>constructionCheck(state,'senate',site.id,building).ok);
    if(site){const result=startConstruction(state,'senate',site.id,building);assert.equal(result.ok,true);orders.push({month,kind:'build',id:building,site:site.id,cost:result.cost})}
   }
  }
  tick(state);
  if(month%24===0)state=upgradeSave(structuredClone(state));
  if([12,36,120,240,360].includes(month))snapshots.push(summary(month));
 }
 reports.push({policy,orders,counts:{research:orders.filter(order=>order.kind==='research').length,builds:orders.filter(order=>order.kind==='build').length,materialBuys:orders.filter(order=>order.kind==='materials').length},snapshots});
}
assert.equal(reports[0].snapshots[0].treasury,reports[1].snapshots[0].treasury);
assert.equal(reports[0].snapshots[0].treasury,reports[2].snapshots[0].treasury);
console.log(JSON.stringify({source:{year:source.year,month:source.month,seed:source.seed},reports}));
