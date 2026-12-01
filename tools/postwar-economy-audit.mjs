import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {upgradeSave,tick,nationalBudget,researchInnovation,startConstruction,adoptIdea} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const source=JSON.parse(await readFile(process.env.SPQR_POSTWAR_SAVE||resolve(root,'outputs/senate-active-browser/postwar-unfinalized.json'),'utf8'));
assert.equal(source.campaignOutcome?.winner,'senate');
let active=upgradeSave(structuredClone(source)),control=upgradeSave(structuredClone(source));
const record=(s,month)=>{
 const owned=s.regions.filter(r=>r.owner==='senate'),budget=nationalBudget(s,'senate');
 return {month,date:`${s.month}/${Math.abs(s.year)} BCE`,treasury:s.factions.senate.treasury,territories:owned.length,averageLoyalty:Math.round(owned.reduce((sum,r)=>sum+r.loyalty,0)/owned.length),tax:Math.round(budget.tax*100)/100,buildingIncome:budget.buildingIncome,buildingUpkeep:budget.buildingUpkeep,ideaUpkeep:budget.ideaUpkeep,projectedNet:budget.projectedNet,workshops:owned.flatMap(r=>r.buildings).filter(id=>id==='workshop').length};
};
const checkpoints=[];
for(let month=0;month<120;month++){
 if(month===0)assert.equal(researchInnovation(active,'senate','material','craft-workshops').ok,true);
 if(month===4)assert.equal(startConstruction(active,'senate','roma','workshop').ok,true);
 if(month===8)assert.equal(researchInnovation(active,'senate','idea','public-works').ok,true);
 if(month===12)assert.equal(adoptIdea(active,'senate','public-works',0).ok,true);
 if(month===15)assert.equal(startConstruction(active,'senate','t014','workshop').ok,true);
 tick(active);tick(control);
 if([12,36,60,84,120].includes(month+1))checkpoints.push({control:record(control,month+1),active:record(active,month+1)});
}
console.log(JSON.stringify(checkpoints,null,2));
