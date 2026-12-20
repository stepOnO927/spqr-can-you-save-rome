import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,tick,upgradeSave,nationalBudget,resolveBattle,region} from '../engine.js';
import {probePositions} from '../reconnaissance.js';
import {strategicRetreat} from '../grand-operations.js';
import {reserveFleet} from '../naval.js';

test('fleet expenses count in the same month as army pay, with no double charge',()=>{
 for(const cash of [3,13,-100]){
  const s=newGrandGame('caesar');s.wars=[];
  const f=s.factions.caesar,b=nationalBudget(s,'caesar');
  f.treasury=cash;f.stability=70;
  const unit=army(s,'xiii');unit.morale=65;
  tick(s);
  const debt=cash+b.projectedNet<0;
  assert.equal(f.treasury,Math.max(-100,cash+b.projectedNet));
  assert.equal(unit.morale,debt?61:65);
  assert.equal(f.stability,70+b.stability-(debt?3:0));
 }
});

test('arrears and laying up a battered fleet cannot restore morale after reload',()=>{
 const initial=newGrandGame('caesar');initial.wars=[];
 initial.factions.caesar.treasury=-100;
 army(initial,'xiii').morale=10;
 initial.naval.fleets.find(f=>f.id==='caesar-adriatic').morale=5;
 const s=upgradeSave(JSON.parse(JSON.stringify(initial)));
 const fleet=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
 tick(s);
 assert.equal(army(s,'xiii').morale,10);
 assert.equal(fleet.morale,5);
 assert.ok(reserveFleet(s,'caesar',fleet.id).ok);
 assert.equal(fleet.morale,5);
});

test('probing and retreating never improve the morale of survivors',()=>{
 const s=newGrandGame('caesar'),unit=army(s,'xiii');
 unit.morale=10;
 assert.ok(probePositions(s,'xiii','italiaN').ok);
 assert.equal(unit.morale,10);
 const other=newGrandGame('caesar'),retiring=army(other,'xiii');
 retiring.region='t034';retiring.morale=10;
 const result=strategicRetreat(other,retiring.id,'t035');
 assert.ok(result.ok);
 assert.equal(retiring.morale,10);
 assert.equal(result.moraleCost,0);
});

test('a defeated army below the battle morale floor receives no rally bonus',()=>{
 const s=newGrandGame('caesar'),attacker=army(s,'xiii'),defender=army(s,'italy');
 attacker.morale=10;attacker.men=100;attacker.move={to:'italiaN',remaining:1};
 resolveBattle(s,attacker,defender,region(s,'italiaN'));
 assert.equal(s.battles[0].attackerWins,false);
 assert.equal(attacker.morale,10);
});

import {budgetHtml} from '../budget-ui.js';
import {eventText} from '../campaign-reports.js';
import {assessment} from '../reconnaissance.js';
import {notificationsHtml,briefingHtml} from '../reports-ui.js';

function insolvent(){
 const s=newGrandGame('caesar');
 s.wars=[];
 s.factions.caesar.treasury=-100;
 for(const route of s.naval.routes)route.pausedBy=['caesar'];
 return s;
}
test('sustained unfunded payroll gives two warning months and persists across reload',()=>{
 let s=insolvent();
 const original=s.armies.filter(a=>a.owner==='caesar').map(a=>[a.id,a.men]);
 const notices=()=>s.campaignEvents.filter(e=>e.type==='armyArrears');
 assert.equal(s.factions.caesar.unpaidMonths,undefined);
 for(let i=1;i<=2;i++){
  tick(s);
  assert.equal(s.factions.caesar.unpaidMonths,i);
  for(const [id,count] of original)assert.equal(army(s,id).men,count);
  assert.equal(notices().length,1);
  assert.match(notificationsHtml(s,'en'),/Army pay warning/);
  assert.match(notificationsHtml(s,'zh'),/陆军欠饷警告/);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
 }
 assert.match(budgetHtml(s,'en'),/recurring deficit: 2.*month 3, 2%/);
 assert.match(budgetHtml(s,'zh'),/已连续 2 个月.*第 3 个月.*2%/);
 assert.equal(assessment(s,'xiii','italiaN').campaignBudget.unpaidMonths,2);
 const before=nationalBudget(s,'caesar').armyUpkeep;
 tick(s);
 assert.equal(s.factions.caesar.unpaidMonths,3);
 for(const [id,count] of original)assert.equal(army(s,id).men,count-Math.floor(count*.02));
 const loss=original.reduce((n,[,men])=>n+Math.floor(men*.02),0);
 assert.equal(notices()[0].departed,loss);
 assert.equal(notices()[0].severity,'major');
 assert.ok(s.briefings[0].eventIds.includes(notices()[0].id));
 assert.ok(nationalBudget(s,'caesar').armyUpkeep<before);
 assert.equal(s.campaignEvents.some(e=>e.type==='battle'),false);
 assert.match(eventText(s,notices()[0],'zh').description,/不计入战损/);
 assert.match(eventText(s,notices()[0],'en').description,/excluded from combat losses/);
 tick(s);
 assert.equal(notices()[0].severity,'routine');
 assert.match(briefingHtml(s,'en'),/Troops desert over unpaid wages/);
 assert.match(briefingHtml(s,'zh'),/军队因欠饷出现逃兵/);
 assert.ok(briefingHtml(s,'en').includes(notices()[0].departed+' troops left'));
 assert.equal(s.notifications.filter(n=>n.eventId===notices()[0].id).length,0);
 const remaining=army(s,'xiii').men;
 s.factions.caesar.treasury=100;
 tick(s);
 assert.equal(s.factions.caesar.unpaidMonths,undefined);
 assert.equal(army(s,'xiii').men,remaining);
 assert.equal(notices()[0].months,0);
 s.factions.caesar.treasury=-100;
 tick(s);
 assert.equal(s.factions.caesar.unpaidMonths,1);
 assert.equal(army(s,'xiii').men,remaining);
});
test('AI armies follow the same payroll rule without revealing their losses',()=>{
 const s=insolvent();
 s.player='senate';
 // Exclude the separate peacetime demobilization order from this comparison.
 s.aiLevyReleaseDates={caesar:s.year*12+s.month};
 s.factions.caesar.unpaidMonths=2;
 const troops=()=>s.armies.filter(a=>a.owner==='caesar');
 const afterLoss=troops().reduce((n,a)=>n+a.men-Math.floor(a.men*.02),0);
 tick(s);
 assert.equal(s.factions.caesar.unpaidMonths,3);
 assert.equal(troops().reduce((n,a)=>n+a.men,0),afterLoss);
 assert.ok(!s.campaignEvents.some(e=>e.type==='armyArrears'&&e.factionId==='caesar'));
});
