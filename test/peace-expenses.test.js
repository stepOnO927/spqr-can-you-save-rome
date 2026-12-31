import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick,nationalBudget} from '../engine.js';
import {recruitmentQuote} from '../recruitment.js';
import {budgetHtml} from '../budget-ui.js';

function peace(){
 const s=newGrandGame('caesar');
 s.wars=[['caesar','rebels']];
 s.campaignOutcome={winner:'caesar',loser:'senate',kind:'settlement',year:s.year,month:s.month};
 return s;
}
test('postwar expenses expire from the signed date and foreign war restores full rates',()=>{
 const s=peace(),b=nationalBudget(s,'caesar');
 assert.equal(b.peace,48);
 assert.match(budgetHtml(s,'en'),/48 months left/);
 assert.match(budgetHtml(s,'zh'),/剩余 48 个月/);
 assert.equal(nationalBudget(s,'senate').peace,0);
 s.wars.push(['egypt','caesar']);
 const full=nationalBudget(s,'caesar');
 assert.equal(full.peace,0);
 assert.equal(full.navyUpkeep,b.navyUpkeep);
 assert.equal(full.regionalFood,2*b.regionalFood);
 s.wars.pop();
 s.year+=3;
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(nationalBudget(loaded,'caesar').peace,12);
 loaded.year++;
 assert.equal(nationalBudget(loaded,'caesar').armyUpkeep,full.armyUpkeep);
 assert.equal(nationalBudget(loaded,'caesar').foodNet,full.foodNet);
});
test('levy forecast charges full cost above the postwar troop limit',()=>{
 const s=peace();
 for(const men of [9000,11000,12000,18000]){
  s.armies.find(a=>a.id==='xiii').men=men-5400;
  const b=nationalBudget(s,'caesar'),q=recruitmentQuote(s,'cisalpine');
  s.armies.find(a=>a.id==='xiii').men+=3000;
  const after=nationalBudget(s,'caesar');
  assert.equal(q.monthlyTreasury,after.armyUpkeep-b.armyUpkeep);
  assert.equal(q.monthlyFood,after.troopFood-b.troopFood);
  if(men>=12000)assert.ok(Math.abs(q.monthlyTreasury-3000/1100)<1e-8);
 }
});

for(const id of ['caesar','senate'])test(id+' receives all 48 reduced bills including the last forecast after reload',()=>{
 const s=newGrandGame(id);
 s.wars=[];
 s.month=12;s.year=-1;
 s.campaignOutcome={winner:id,loser:id==='caesar'?'senate':'caesar',kind:'settlement',year:-4,month:1};
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 for(const remaining of [1,0]){
  const f=loaded.factions[id],cash=f.treasury,food=f.food;
  const quote=nationalBudget(loaded,id);
  assert.equal(quote.peace,remaining);
  tick(loaded);
  assert.equal(f.treasury-cash,quote.projectedNet);
  assert.equal(f.food-food,quote.foodNet);
 }
 assert.equal(loaded.year,1);
});
