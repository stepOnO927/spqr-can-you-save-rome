import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick,researchInnovation,startConstruction} from '../engine.js';
import {development,materialProduction} from '../development.js';

let state=newGrandGame('caesar');
const owner='caesar',mine='t033',opening=structuredClone(state.factions[owner]);
assert.equal(researchInnovation(state,owner,'material','quarrying').ok,true);
let turns=0;
const advanceUntil=condition=>{
 while(!condition()){
  if(++turns>24)throw new Error('Earned mine route exceeded 24 months');
  tick(state);
  if([6,12].includes(turns))state=upgradeSave(structuredClone(state));
 }
};
advanceUntil(()=>development(state,owner).knownMaterial.includes('quarrying'));
assert.equal(researchInnovation(state,owner,'material','metal-extraction').ok,true);
advanceUntil(()=>development(state,owner).knownMaterial.includes('metal-extraction'));
assert.equal(startConstruction(state,owner,mine,'mine').ok,true);
advanceUntil(()=>state.regions.find(site=>site.id===mine).buildings.includes('mine'));
const before=development(state,owner).materials.metal;
tick(state);turns++;
const site=state.regions.find(region=>region.id===mine);
assert.equal(site.resource,'timber');assert.equal(site.metalDeposit,true);
assert.ok(site.buildings.includes('mine'));
assert.equal(development(state,owner).materials.metal,before+2);
assert.ok(materialProduction(state,owner).natural.timber>=2);
assert.ok(state.factions[owner].treasury<opening.treasury);
const mineCheckpoint={month:turns,treasury:state.factions[owner].treasury,metal:development(state,owner).materials.metal,timber:development(state,owner).materials.timber};
while(turns<36){
 tick(state);turns++;
 if(turns===24)state=upgradeSave(structuredClone(state));
}
assert.equal(state.regions.length,121);
assert.ok(Number.isFinite(state.factions[owner].treasury));
console.log(JSON.stringify({months:turns,site:site.name[0],metalGained:2,timberPerMonth:materialProduction(state,owner).natural.timber,mineCheckpoint,finalTreasury:state.factions[owner].treasury,holdings:state.regions.filter(r=>r.owner===owner).length,saveUpgrades:[6,12,24]}));
