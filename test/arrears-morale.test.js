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
