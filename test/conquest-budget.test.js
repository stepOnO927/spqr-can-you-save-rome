import test from 'node:test';
import assert from 'node:assert/strict';
import {requestReinforcements} from '../reconnaissance.js';
import {newGrandGame,aiTurn,nationalBudget,upgradeSave} from '../engine.js';
function conquest(cash,pending,returning=true){
 let s=newGrandGame('parthia'),f=s.factions.caesar,a=s.armies.find(a=>a.id==='viii');
 const city=s.regions.find(r=>r.id==='t022');city.owner='caesar';a.region=city.id;
 const date={year:s.year,month:s.month};
 a.lastSiegeCapture={regionId:a.region,...date};
 const fleet=s.naval.fleets.find(v=>v.id==='caesar-adriatic');
 if(returning)Object.assign(fleet,{port:null,reserve:false,order:{kind:'return',path:[],target:'cisalpine',targetPort:'cisalpine'}});
 if(pending)assert.ok(requestReinforcements(s,'xiii','caesar').ok);
 f.treasury=cash;f.food=60;
 return upgradeSave(JSON.parse(JSON.stringify(s)));
}


test('urban siege follow-up covers the final fleet payroll even in port waters',()=>{
 for(const [pending,cash] of [[false,39],[true,42]]){
  for(const [returning,delta] of [[true,-1],[true,0],[false,-1]]){
   const s=conquest(cash+delta,pending,returning),f=s.factions.caesar;
   const men=pending?6000:3000;
   const budget=nationalBudget({...s,armies:[...s.armies,{owner:'caesar',men}]},'caesar');
   assert.equal(24-budget.projectedNet,cash);
   const count=s.armies.length;
   aiTurn(s,'caesar');
   const funded=!returning||delta===0;
   assert.equal(s.armies.find(a=>a.id==='viii').reconPending?.kind==='reinforce',funded);
   assert.equal(s.armies.length,count);
   assert.equal(f.treasury,cash+delta-(funded?24:0));
   assert.equal(f.food,60-(funded?6:0));
  }
 }
});
