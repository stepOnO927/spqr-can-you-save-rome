import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,army,region} from '../engine.js';

function front(home,target,min,max){
 const s=newGrandGame('parthia');
 s.month=5;s.seed=29;
 const unit=army(s,'xiii');
 unit.region=home;unit.men=4060;unit.morale=71;
 region(s,'italiaN').owner=region(s,home).owner='caesar';
 s.militaryRecon=[{owner:'caesar',regionId:target,year:s.year,month:4,armyId:unit.id,source:'probe',min,max}];
 return s;
}

test('the Italian column takes the inland leg regardless of concealed enemy numbers',()=>{
 for(const men of [150,50000]){
  const s=front('italiaN','t014',500,2000);
  Object.assign(army(s,'italy'),{region:'t014',men});
  aiTurn(s,'caesar');
  const a=army(s,'xiii');
  assert.equal(a.region,'italiaN');
  assert.equal(a.move?.to,'t014');
  assert.ok(a.move.remaining>1);
 }
});

test('one inconclusive contact near Rome permits a paid follow-up',()=>{
 const s=front('t014','roma',null,null);
 const control=structuredClone(s);
 control.militaryRecon.push({...control.militaryRecon[0],month:3});
 aiTurn(s,'caesar');aiTurn(control,'caesar');
 const a=army(s,'xiii');
 assert.equal(a.reconPending?.regionId,'roma');
 assert.ok(!a.move);
 assert.ok(!army(control,'xiii').reconPending);
 assert.equal(control.factions.caesar.food-s.factions.caesar.food,a.reconPending.kind==='probe'?3:2);
});

test('fresh reports can encourage or deter a march on Rome',()=>{
 for(const [min,max,attack] of [[0,500,true],[16000,22000,false]]){
  const s=front('t014','roma',min,max);
  aiTurn(s,'caesar');
  assert.equal(army(s,'xiii').move?.to==='roma',attack);
 }
});
