import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,setTax,tick,upgradeSave} from '../engine.js';
import {nationalBudget} from '../national-budget.js';
import {budgetHtml} from '../budget-ui.js';
import {fleetUpkeepDue,reserveFleet} from '../naval.js';

test('tax preview uses the real next-month budget and discloses local costs in both languages',()=>{
 for(const current of ['low','normal','high']){
  const state=newGrandGame('caesar');assert.equal(setTax(state,'caesar',current),true);
  const en=budgetHtml(state,'en'),zh=budgetHtml(state,'zh');
  for(const [level,labelEn,labelZh,pressureEn,pressureZh] of [
   ['low','Low tax','低税','loyalty +1, satisfaction +2','忠诚＋1、满意度＋2'],
   ['normal','Normal tax','标准税','no base loyalty or satisfaction change','忠诚与满意度无基础变化'],
   ['high','High tax','高税','loyalty −2, satisfaction −2','忠诚−2、满意度−2']
  ]){
   const hypothetical=upgradeSave(JSON.parse(JSON.stringify(state)));
   assert.equal(setTax(hypothetical,'caesar',level),true);
   const projected=nationalBudget(hypothetical,'caesar').projectedNet;
   const signed=`${projected>=0?'+':''}${projected}`;
   assert.ok(en.includes(`${labelEn}${level===current?' (current)':''}: projected treasury ${signed}; ${pressureEn}`));
   assert.ok(zh.includes(`${labelZh}${level===current?'（当前）':''}: 预计国库 ${signed}; ${pressureZh}`));
  }
 }
});

test('the food budget explains its deficit and dates the current-rate shortage in both languages',()=>{
 const state=newGrandGame('caesar');state.factions.caesar.food=5;
 const budget=nationalBudget(state,'caesar');
 assert.ok(budget.foodNet<0);
 assert.equal(budget.foodNet,Math.round(budget.foodProduction-budget.troopFood-budget.regionalFood-budget.tenantFood-budget.requisitionLoss)+budget.homeFood+budget.officeFood+budget.ideaFood+budget.buildingFood);
 const months=Math.floor(state.factions.caesar.food/-budget.foodNet)+1;
 const en=budgetHtml(state,'en'),zh=budgetHtml(state,'zh');
 for(const label of ['Local food production','Army rations','Regional consumption','Projected food change'])assert.ok(en.includes(label));
 for(const label of ['地方粮食产出','军队口粮','地方消耗','预计粮食变化'])assert.ok(zh.includes(label));
 assert.match(en,new RegExp(`about ${months} month`));
 assert.match(zh,new RegExp(`约${months}个月后`));
 assert.match(en,/trade or war can change this/i);
 const site=state.regions.find(r=>r.owner==='caesar');
 site.buildings.push('granary');site.grainReserve=8;
 state.armies.find(a=>a.owner==='caesar').men+=2400;
 const stored=nationalBudget(state,'caesar');
 assert.equal(stored.granaryFood,8);
 assert.ok(stored.foodNet<0);
 const withGranary=budgetHtml(state,'en'),withGranaryZh=budgetHtml(state,'zh');
 assert.match(withGranary,/Food held in provincial grain stores<\/td><td>8/);
 assert.match(withGranary,/provincial grain stores may delay the shortage/i);
 assert.match(withGranaryZh,/行省储粮设施存粮<\/td><td>8/);
 assert.match(withGranaryZh,/行省储粮设施可能延后缺粮/);
});

test('the treasury budget dates debt risk and explains an existing deficit in both languages',()=>{
 const state=newGrandGame('caesar'),f=state.factions.caesar;
 f.treasury=28;
 const budget=nationalBudget(state,'caesar');
 assert.ok(budget.projectedNet<0);
 const months=Math.floor(f.treasury/-budget.projectedNet)+1;
 assert.match(budgetHtml(state,'en'),new RegExp(`treasury may fall below zero in about ${months} month`));
 assert.match(budgetHtml(state,'zh'),new RegExp(`国库约${months}个月后会低于零`));
 f.treasury=-1;
 assert.match(budgetHtml(state,'en'),/stability takes a 3-point penalty and every army loses 4 morale \(floor 20\), even with full local supply/);
 assert.match(budgetHtml(state,'zh'),/稳定度每月另受3点惩罚、所有军队士气每月−4（最低20），即使当地补给充足/);
 assert.doesNotMatch(budgetHtml(state,'en'),/treasury may fall below zero in about/);
 f.treasury=28;
 state.armies.forEach(a=>{if(a.owner==='caesar')a.men=0});
 for(const site of state.regions.filter(r=>r.owner==='caesar'))site.tax+=5;
 assert.ok(nationalBudget(state,'caesar').projectedNet>=0);
 assert.doesNotMatch(budgetHtml(state,'en'),/treasury may fall below zero in about/);
});

test('an urgent deficit names the real saving and readiness cost of laying up an idle war fleet',()=>{
 const state=newGrandGame('caesar'),fleet=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
 state.factions.caesar.treasury=28;
 const before=nationalBudget(state,'caesar').projectedNet,current=fleetUpkeepDue(fleet),reserved=fleetUpkeepDue({...fleet,reserve:true});
 assert.ok(before<0&&current-reserved>=2);
 const en=budgetHtml(state,'en'),zh=budgetHtml(state,'zh');
 assert.match(en,new RegExp(`Caesarian Coastal Fleet is idle in port and costs ${current}¤/month.*about ${reserved}¤.*from ${before}¤ to ${before+current-reserved}¤/month`));
 assert.match(zh,new RegExp(`凯撒沿岸舰队停泊待命.*每月耗费${current}¤.*降至${reserved}¤.*由${before}¤变为${before+current-reserved}¤`));
 assert.match(en,/Transport stops, battle readiness falls to 40%, and remobilization takes two months/);
 assert.match(zh,/停用运兵，战备降至40%，重新整备需两个月/);
 assert.equal(reserveFleet(state,'caesar',fleet.id).ok,true);
 assert.equal(nationalBudget(state,'caesar').projectedNet,before+current-reserved);
 const restored=upgradeSave(structuredClone(state));
 assert.equal(restored.naval.fleets.find(f=>f.id===fleet.id).reserve,true);
 assert.doesNotMatch(budgetHtml(restored,'en'),/data-fleet-budget-option/);
 state.factions.caesar.treasury=500;
 assert.doesNotMatch(budgetHtml(state,'zh'),/data-fleet-budget-option/);
});

test('debt lowers morale at monthly settlement even when a friendly army has full operational supply',()=>{
 const state=newGrandGame('caesar');state.wars=[];
 const unit=state.armies.find(a=>a.owner==='caesar');
 unit.region=state.regions.find(r=>r.owner==='caesar'&&r.id==='narbo').id;
 unit.morale=72;
 state.factions.caesar.treasury=-100;
 state.factions.caesar.food=100;
 state.factions.caesar.stability=70;
 const priorStability=state.factions.caesar.stability;
 const budget=nationalBudget(state,'caesar');
 tick(state);
 assert.ok(state.factions.caesar.treasury<0);
 assert.equal(unit.morale,68);
 assert.equal(state.factions.caesar.stability,Math.min(100,priorStability+budget.stability)-3);
});
