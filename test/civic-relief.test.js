import test from 'node:test';
import assert from 'node:assert/strict';
import {nationalBudget,newGrandGame,upgradeSave,tick,aiTurn} from '../engine.js';
import {emergencyRelease,emergencyReleasePlan,civicReliefPlan,fundCivicRelief} from '../civic-relief.js';
import {budgetHtml} from '../budget-ui.js';

test('relief is paid once even across a JSON save and resets at the calendar boundary',()=>{
 let s=newGrandGame('senate');
 s.month=12;s.wars=[];
 const f=s.factions.senate;
 f.stability=0;f.treasury=100;
 assert.ok(fundCivicRelief(s).ok);
 assert.equal(f.stability,3);
 assert.equal(f.treasury,90);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(fundCivicRelief(s).reason,'paid');
 assert.equal(s.factions.senate.treasury,90);
 assert.match(budgetHtml(s,'en'),/Civic relief paid this month.*?-10/);
 assert.match(budgetHtml(s,'zh'),/本月已付民生救济费.*?-10/);
 tick(s);
 assert.equal(s.month,1);
 assert.doesNotMatch(budgetHtml(s,'en'),/Civic relief paid this month/);
 assert.ok(fundCivicRelief(s).ok);
});

test('low reserves warn of renewed debt, and the poor, stable or finalized cannot spend',()=>{
 const s=newGrandGame('caesar'),f=s.factions.caesar;
 f.stability=45;
 assert.equal(fundCivicRelief(s).reason,'stable');
 f.stability=44;f.treasury=9;
 assert.equal(fundCivicRelief(s).reason,'funds');
 assert.equal(f.treasury,9);
 f.treasury=10;
 assert.match(budgetHtml(s,'en'),/projected debt would cost 3 stability/);
 assert.match(budgetHtml(s,'zh'),/预计下月会负债/);
 assert.ok(fundCivicRelief(s).ok);
 assert.equal(f.stability,47);
 assert.equal(f.treasury,0);
 s.achievementState={finalized:true};
 assert.equal(civicReliefPlan(s).reason,'campaign');
 assert.doesNotMatch(budgetHtml(s,'en'),/id="civic-relief"/);
});

test('the AI uses the same dated relief order',()=>{
 const s=newGrandGame('caesar'),f=s.factions.senate;
 f.stability=10;f.treasury=500;
 aiTurn(s,'senate');
 assert.equal(f.lastCivicRelief.cost,10);
 assert.equal(fundCivicRelief(s,'senate').reason,'paid');
 assert.equal(s.factions.caesar.lastCivicRelief,undefined);
});

test('emergency discharge costs field strength, matches the real budget and is faction-wide once a month',()=>{
 const s=newGrandGame('caesar'),f=s.factions.caesar;
 f.stability=0;
 assert.equal(emergencyReleasePlan(s),null);
 f.treasury=-100;
 f.stability=45;
 assert.equal(emergencyReleasePlan(s),null);
 f.stability=44;
 const before=nationalBudget(s,'caesar'),pool=f.manpower;
 const choice=emergencyReleasePlan(s).options.find(o=>o.id==='xiii');
 assert.equal(choice.remaining,4200);
 assert.equal(choice.released,3000);
 assert.match(budgetHtml(s,'zh'),/战时紧急遣散/);
 assert.match(budgetHtml(s,'en'),/Monthly saving 2¤/);
 assert.ok(emergencyRelease(s,'xiii').ok);
 assert.equal(f.manpower,pool+2250);
 assert.equal(f.treasury,-100);
 const after=nationalBudget(s,'caesar');
 assert.equal(after.projectedNet-before.projectedNet,choice.saving);
 assert.equal(after.projectedNet,choice.net);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.ok(!emergencyRelease(loaded,'viii').ok);
 assert.match(budgetHtml(loaded,'en'),/Emergency discharge this month/);
 tick(loaded);
 assert.ok(emergencyRelease(loaded,'viii').ok);
});

test('a field order, hostile contact, peacetime or a terminal save blocks emergency release',()=>{
 for(const key of ['move','siege','reconPending','trainingRemaining','hostile','peace','ended']){
  const s=newGrandGame('caesar');
  Object.assign(s.factions.caesar,{treasury:-100,stability:0});
  const unit=s.armies.find(a=>a.id==='xiii');
  if(key==='hostile')s.armies.find(a=>a.id==='italy').region=unit.region;
  else if(key==='peace')s.wars=[];
  else if(key==='ended')s.achievementState={finalized:true};
  else unit[key]=1;
  assert.ok(!emergencyRelease(s,'xiii').ok,key);
  assert.equal(unit.men,7200);
 }
});
