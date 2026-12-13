// Compare a paid, stocked local granary with no project at an isolated front.
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick,army,region,armySupply} from '../engine.js';
import {constructionCheck,startConstruction} from '../development.js';
import {encircled,supplySources} from '../grand-operations.js';

const setup=()=>{
 const s=newGrandGame('senate');s.seed=503;s.difficulty='standard';
 const camp=region(s,'t037'),unit=army(s,'spain');
 camp.owner='senate';camp.loyalty=65;unit.region=camp.id;
 assert.equal(encircled(s,unit),true);assert.equal(armySupply(s,unit),.18);
 return s;
};
const trial=build=>{
 let s=setup(),cost=0;
 if(build){const quote=constructionCheck(s,'senate','t037','granary');assert.equal(quote.ok,true);cost=quote.cost;assert.equal(startConstruction(s,'senate','t037','granary').ok,true)}
 const snapshots=[];
 for(let month=1;month<=8;month++){
  tick(s);
  const site=region(s,'t037'),unit=army(s,'spain');
  snapshots.push({month,men:unit?.men??0,morale:unit?.morale??null,supply:unit?armySupply(s,unit):0,siteOwner:site.owner,grainReserve:site.grainReserve||0,granary:site.buildings.includes('granary'),construction:site.construction?.remaining??0,treasury:s.factions.senate.treasury,food:s.factions.senate.food,localSource:supplySources(s,'senate').some(r=>r.id===site.id)});
  if(month===2){const before={men:unit?.men,construction:site.construction?.remaining};s=upgradeSave(JSON.parse(JSON.stringify(s)));assert.equal(army(s,'spain')?.men,before.men);assert.equal(region(s,'t037').construction?.remaining,before.construction)}
 }
 return {build,cost,snapshots};
};
const without=trial(false),withGranary=trial(true);
assert.equal(withGranary.cost,18);
assert.equal(withGranary.snapshots[2].granary,true);
assert.equal(withGranary.snapshots[2].grainReserve,0);
assert.equal(withGranary.snapshots[2].supply,.18);
assert.equal(withGranary.snapshots[7].men,without.snapshots[7].men);
let stocked=setup();
region(stocked,'t037').buildings.push('granary');region(stocked,'t037').grainReserve=2;
const stockedOpening=armySupply(stocked,army(stocked,'spain'));
const stockedMonths=[];
for(let month=1;month<=8;month++){
 tick(stocked);
 stockedMonths.push({month,men:army(stocked,'spain')?.men??0,supply:armySupply(stocked,army(stocked,'spain')),grainReserve:region(stocked,'t037').grainReserve});
}
const stockedEnding={men:army(stocked,'spain')?.men??0,supply:armySupply(stocked,army(stocked,'spain')),grainReserve:region(stocked,'t037').grainReserve};
assert.equal(stockedOpening,1);
assert.deepEqual(stockedMonths.slice(0,2).map(month=>month.grainReserve),[0,0]);
assert.equal(stockedEnding.supply,.18);
assert.ok(stockedEnding.men>without.snapshots[7].men&&stockedEnding.men<6700);
console.log(JSON.stringify({without,withGranary,stocked:{openingSupply:stockedOpening,months:stockedMonths,ending:stockedEnding}},null,2));
