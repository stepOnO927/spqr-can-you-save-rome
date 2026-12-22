import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,region,tick,nationalBudget,upgradeSave,aiTurn} from '../engine.js';
import {militaryResult} from '../campaign-outcome.js';
import {requestReinforcements,advanceRecon} from '../reconnaissance.js';

function lastColumn(side){
 const s=newGrandGame(side),winner=side==='caesar'?'senate':'caesar';
 region(s,side==='senate'?'roma':'cisalpine').owner=winner;
 const unit=s.armies.find(a=>a.id===(side==='caesar'?'viii':'spain'));
 s.armies=s.armies.filter(a=>a.owner!==side||a===unit);
 unit.men=1300;
 unit.region=s.regions.find(r=>r.owner===side&&(r.port||r.terrain==='urban')).id;
 s.battles=[{year:s.year-1,month:1,attacker:{owner:winner},defender:{owner:side},attackerWins:true}];
 Object.assign(s.factions[side],{treasury:24,food:6,manpower:3000});
 s.lastWarContribution={[side]:s.year*12+s.month};
 return {s,winner,unit};
}

for(const side of ['caesar','senate']){
 test(side+' can spend the last levy on reinforcements without triggering defeat on payment',()=>{
  const {s,winner,unit}=lastColumn(side);
  unit.men=2900;
  assert.equal(militaryResult(s,winner),null);
  assert.ok(requestReinforcements(s,unit.id).ok);
  assert.equal(s.factions[side].manpower,0);
  const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(militaryResult(saved,winner),null);
  advanceRecon(saved);advanceRecon(saved);
  assert.equal(saved.armies.find(a=>a.id===unit.id).men,5900);
  assert.equal(militaryResult(saved,winner),null);
 });
 test(side+' AI can order emergency reinforcements before the monthly victory check',()=>{
  const {s,winner,unit}=lastColumn(side);
  s.player='parthia';
  aiTurn(s,side);
  assert.equal(unit.reconPending?.kind,'reinforce');
  assert.equal(militaryResult(s,winner),null);
 });
 test(side+' monthly AI settlement waits for the last paid column across save and reload',()=>{
  const {s,unit}=lastColumn(side);
  s.player='parthia';
  s.factions[side].food=45;
  s.factions[side].treasury=Math.max(30,28-nationalBudget(s,side).projectedNet);
  tick(s);
  assert.equal(unit.reconPending?.kind,'reinforce');
  assert.ok(s.factions[side].manpower<3000);
  assert.ok(!s.civilWarOutcome);
  const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
  tick(saved);
  const column=saved.armies.find(a=>a.id===unit.id);
  assert.notEqual(column?.reconPending?.kind,'reinforce');
  if(side==='caesar'){
   assert.ok(column.men>4000);
   assert.ok(!saved.civilWarOutcome);
  }else{
   assert.ok(saved.battles.some(b=>b.defender?.owner===side&&b.defender.men>=4000));
   assert.equal(saved.civilWarOutcome?.basis,'field-collapse');
  }
 });
 test(side+' cannot delay defeat using a captured levy base, scouts, or an invalid order',()=>{
  for(const change of ['captured','scouts','delayed','destroyed']){
   const {s,winner,unit}=lastColumn(side);
   assert.ok(requestReinforcements(s,unit.id).ok);
   if(change==='captured')region(s,unit.region).owner=winner;
   if(change==='scouts')unit.reconPending.kind='scouts';
   if(change==='delayed')unit.reconPending.remaining=20;
   if(change==='destroyed')unit.men=0;
   assert.equal(militaryResult(s,winner)?.basis,'field-collapse',change);
  }
 });
}
