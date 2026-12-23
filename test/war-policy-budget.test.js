import test from 'node:test';
import assert from 'node:assert/strict';
import {aiTurn,newGrandGame,nationalBudget,upgradeSave} from '../engine.js';
import {ideaAdoptionPlan} from '../development.js';
import {requestReinforcements} from '../reconnaissance.js';

function court(cash,pending=false,idea='public-works'){
 const s=newGrandGame('parthia');
 s.development.caesar.knownIdeas.push(idea);
 if(pending)assert.ok(requestReinforcements(s,'viii','caesar').ok);
 s.factions.caesar.treasury=cash;
 return upgradeSave(JSON.parse(JSON.stringify(s)));
}

test('a wartime policy that deepens a deficit leaves a year of pay and one levy',()=>{
 for(const [pending,monthly] of [[false,-14],[true,-17]]){
  const boundary=24+12-monthly*12;
  for(const cash of [boundary-1,boundary]){
   const s=court(cash,pending),d=s.development.caesar;
   assert.equal(ideaAdoptionPlan(s,'caesar','public-works',0).cost,12);
   assert.equal(nationalBudget(s,'caesar').projectedNet,-13);
   aiTurn(s,'caesar');
   assert.equal(d.adoption?.ideaId,cash===boundary?'public-works':undefined);
   assert.equal(s.factions.caesar.treasury,cash-(cash===boundary?12:0));
   assert.deepEqual(d.slots.economy,[null],'the forecast cannot activate an idea');
   assert.equal(s.armies.filter(a=>a.owner==='caesar').length,2);
   assert.equal(s.armies.some(a=>a.owner==='caesar'&&a.reconPending?.kind==='reinforce'),pending);
  }
 }
});

test('wartime ideas without an added deficit remain available',()=>{
 const s=court(120,false,'senatorial-consultation');
 aiTurn(s,'caesar');
 assert.equal(s.development.caesar.adoption?.ideaId,'senatorial-consultation');
});
