import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js';

function advance(s,months){
  for(let i=0;i<months;i++)tick(s,{autoplayPlayer:true});
}

function patrol(s){
  return s.world.agreementLetters.find(x=>x.actor==='numidia'&&x.target==='mauretania'&&x.patrol);
}

function opening(seed=12357){
  const s=newGame('caesar');
  s.difficulty='expert';
  s.seed=seed;
  advance(s,8);
  assert.equal(patrol(s).status,'pending');
  assert.equal(s.world.lastUnauthorizedAttempt?.numidia,undefined);
  assert.deepEqual(patrol(s).access.permittedTerritories,['mauretania']);
  return s;
}

test('an expert patrol can also review a refusal and stand down',()=>{
  const s=opening(12349);
  advance(s,4);
  assert.equal(patrol(s).status,'refused');
  assert.equal(patrol(s).patrol.reviewed,true);
  assert.equal(s.world.lastUnauthorizedAttempt?.numidia,undefined);
  assert.ok(!s.borderIncidents.some(x=>x.armyId===patrol(s).patrol.army));
});

test('an unmodified expert opening produces a local border incident after a scoped refusal',()=>{
  const s=opening();
  advance(s,4);
  assert.equal(patrol(s).status,'refused');
  const incident=s.borderIncidents.find(x=>x.armyId===patrol(s).patrol.army);
  assert.equal(incident?.territory,'mauretania');
  assert.equal(incident.scope,'local');
  assert.ok(incident.attackerLoss>0&&incident.defenderLoss>0);
  assert.ok(!s.wars.some(w=>w.includes('numidia')&&w.includes('mauretania')));
});

test('a patrol survives a save while the courier returns and rechecks relations',()=>{
  const saved=JSON.stringify(opening());
  const restored=upgradeSave(JSON.parse(saved));
  advance(restored,4);
  assert.equal(restored.borderIncidents.filter(x=>x.attacker==='numidia').length,1);
  const friendly=upgradeSave(JSON.parse(saved));
  friendly.relations['mauretania:numidia']=60;
  advance(friendly,4);
  assert.equal(friendly.world.lastUnauthorizedAttempt?.numidia,undefined);
});

test('a lost reply is not a refusal and cannot authorize an incursion',()=>{
  const s=opening();
  const letter=patrol(s);
  letter.sealed.outcome='no_reply';
  advance(s,4);
  assert.equal(letter.status,'no_reply');
  assert.equal(s.world.lastUnauthorizedAttempt?.numidia,undefined);
});

test('standard courts do not initiate risky peacetime patrols',()=>{
  const s=newGame('caesar');
  s.difficulty='standard';
  s.seed=12345;
  advance(s,12);
  assert.ok(!s.world.agreementLetters.some(x=>x.patrol));
});
