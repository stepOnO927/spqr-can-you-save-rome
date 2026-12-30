import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,nationalBudget} from '../engine.js';
import {grainSalePlan,sellReserveGrain} from '../reserve-grain.js';
import {budgetHtml} from '../budget-ui.js';
import {knowledgeBuyerReserve,exchangeKnowledge,proposeKnowledgeExchange,acceptKnowledgeExchange} from '../development.js';
import {developmentPanel} from '../development-ui.js';

function deficit(){
 const s=newGrandGame('caesar');
 Object.assign(s.factions.caesar,{treasury:-16,food:150});
 return s;
}
test('public grain actually leaves stores, with a cap and a twelve-month receipt',()=>{
 const s=deficit(),before=nationalBudget(s,'caesar');
 assert.ok(grainSalePlan(s).reserve===45+6*Math.max(0,-before.foodNet));
 assert.match(budgetHtml(s,'en'),/Sell 64 grain/);
 assert.match(budgetHtml(s,'zh'),/出售 64 粮食/);
 assert.ok(sellReserveGrain(s));
 assert.equal(s.factions.caesar.food,86);
 assert.equal(s.factions.caesar.treasury,16);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.match(budgetHtml(loaded,'zh'),/本月已售出 64/);
 assert.ok(!sellReserveGrain(loaded));
 loaded.factions.caesar.treasury=-1;loaded.month=12;
 assert.equal(grainSalePlan(loaded).remaining,1);
 assert.equal(sellReserveGrain(loaded),false);
 loaded.year++;loaded.month=1;
 assert.ok(sellReserveGrain(loaded));
 assert.ok(loaded.factions.caesar.food>=45);
});
test('protect a six-month deficit and reject invalid, solvent, peaceful or ended campaigns',()=>{
 for(const change of [s=>s.wars=[],s=>s.factions.caesar.treasury=0,
  s=>s.factions.caesar.food=NaN,s=>s.factions.caesar.food=grainSalePlan(s).reserve+1,
  s=>s.achievementState={finalized:true},s=>s.grandMap=false]){
  const s=deficit();change(s);
  assert.equal(sellReserveGrain(s),false);
 }
 const s=deficit(),reserve=grainSalePlan(s).reserve;
 s.factions.caesar.food=reserve+11;
 assert.equal(grainSalePlan(s).income,5);
 sellReserveGrain(s);
 assert.equal(s.factions.caesar.food,reserve+1);
});
test('the wartime exchange fee preserves AI reserves on both sides of the deal',()=>{
 const s=newGrandGame('egypt');s.relations['caesar:egypt']=60;
 const ask=['material','roadmaking','material','water-control'];
 s.factions.caesar.stability=40;
 const reserve=knowledgeBuyerReserve(s,'caesar');
 s.factions.caesar.treasury=reserve+7;
 assert.equal(proposeKnowledgeExchange(s,'caesar','egypt',...ask).reason,'treasury');
 assert.equal(exchangeKnowledge(s,'egypt','caesar',...ask.slice(2),...ask.slice(0,2)).reason,'treasury');
 s.factions.caesar.treasury++;
 assert.ok(proposeKnowledgeExchange(s,'caesar','egypt',...ask).ok);
 const saved=upgradeSave(structuredClone(s));
 saved.factions.caesar.treasury--;
 for(const lang of ['en','zh'])assert.match(developmentPanel(saved,lang,'material'),/data-accept-exchange-request [^>]*disabled/);
 assert.equal(acceptKnowledgeExchange(saved,'egypt','caesar',...ask).reason,'treasury');
 saved.factions.caesar.treasury++;
 saved.factions.egypt.treasury=8;
 assert.ok(acceptKnowledgeExchange(saved,'egypt','caesar',...ask).ok);
 assert.equal(saved.factions.caesar.treasury,reserve);
 assert.equal(saved.factions.egypt.treasury,0);
});

test('a malformed same-month receipt cannot be rendered or paid twice',()=>{
 const s=deficit();
 s.factions.caesar.lastGrainSale={year:s.year,month:s.month,food:'invalid quantity',income:32};
 assert.equal(sellReserveGrain(s),false);
 assert.doesNotMatch(budgetHtml(s,'en'),/invalid quantity/);
 assert.equal(s.factions.caesar.treasury,-16);
});

test('the first postwar year protects food, honors prior receipts and ends on time',()=>{
 const s=newGrandGame('senate');
 s.wars=[];
 s.civilWarOutcome={year:s.year,month:s.month,kind:'settlement',winner:'senate',loser:'caesar'};
 const f=s.factions.senate;
 f.treasury=-20;f.food=89;
 assert.ok(!sellReserveGrain(s));
 f.food=110;
 const shortage=structuredClone(s);
 shortage.armies.find(a=>a.owner==='senate').men=100000;
 assert.ok(!sellReserveGrain(shortage));
 const recent=structuredClone(s);
 recent.factions.senate.lastGrainSale={year:s.year-1,month:12,income:20,food:40};
 assert.ok(!sellReserveGrain(recent));
 const expired=structuredClone(s);
 expired.year++;
 assert.ok(!sellReserveGrain(expired));
 assert.match(budgetHtml(s,'en'),/first year after/);
 assert.match(budgetHtml(s,'zh'),/战后第一年/);
 assert.ok(sellReserveGrain(s));
 assert.equal(f.food,46);
 assert.equal(f.treasury,12);
});

test('a solvent AI protects the return voyage on either side of a proposed exchange',()=>{
 const s=newGrandGame('egypt');
 s.relations['caesar:egypt']=60;
 const fleet=s.naval.fleets.find(v=>v.owner==='caesar');
 Object.assign(fleet,{port:null,reserve:false,order:{kind:'return',targetPort:'narbo',target:'narbo',path:['ligurian']}});
 const cash=s.factions.caesar;
 assert.ok(cash.stability>=45);
 const payroll=-2*nationalBudget(s,'caesar').projectedNet;
 assert.ok(payroll>0);
 const ask=['material','roadmaking','material','water-control'];
 cash.treasury=payroll+7;
 assert.equal(proposeKnowledgeExchange(s,'caesar','egypt',...ask).reason,'treasury');
 assert.equal(exchangeKnowledge(s,'egypt','caesar',...ask.slice(2),...ask.slice(0,2)).reason,'treasury');
 assert.equal(cash.treasury,payroll+7);
 cash.treasury++;
 assert.ok(proposeKnowledgeExchange(s,'caesar','egypt',...ask).ok);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 restored.factions.caesar.treasury--;
 for(const lang of ['en','zh'])assert.match(developmentPanel(restored,lang,'material'),/data-accept-exchange-request [^>]*disabled/);
 assert.equal(acceptKnowledgeExchange(restored,'egypt','caesar',...ask).reason,'treasury');
 restored.factions.caesar.treasury++;
 assert.ok(acceptKnowledgeExchange(restored,'egypt','caesar',...ask).ok);
 assert.equal(restored.factions.caesar.treasury,payroll);
});

test('players retain the right to spend their last eight on an exchange during a voyage',()=>{
 const s=newGrandGame('caesar');
 s.relations['caesar:egypt']=60;
 Object.assign(s.naval.fleets.find(v=>v.owner==='caesar'),{port:null,reserve:false,order:{kind:'return',targetPort:'narbo',path:['ligurian']}});
 s.factions.caesar.treasury=8;
 assert.ok(exchangeKnowledge(s,'caesar','egypt','material','roadmaking','material','water-control').ok);
 assert.equal(s.factions.caesar.treasury,0);
});
